import { NextAuthOptions } from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter"
import { PrismaClient } from "@prisma/client"
import Stripe from "stripe";
import { Adapter } from "next-auth/adapters";
//import prisma from "../prisma/prisma";
import prisma from "@repo/database";
import type { DefaultSession } from 'next-auth';
import GitHubProvider from 'next-auth/providers/github'
import GoogleProvider from 'next-auth/providers/google'
import EmailProvider from "next-auth/providers/email";
//import authConfig from "./auth.config"
import settings from 'settings/config';
import { createTransport } from "nodemailer"
import axios from 'axios';
 
const websiteId = settings.websiteId;

//export const authOptions: NextAuthOptions = {} // here go all the options.
const useSecureCookies = !!process.env.VERCEL_URL

export const authOptions: NextAuthOptions = {
 providers: [ 
		EmailProvider({
    	from: process.env.EMAIL_FROM,
    	server: {
				host: process.env.EMAIL_SERVER,
				port: 465,
				auth: {
					user: process.env.EMAIL_USER,
					pass: process.env.EMAIL_PASS
				},
			},
			sendVerificationRequest: sendVerificationRequest
		}),
		GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    }),
 ],
 // @ts-ignore
 adapter: PrismaAdapter(prisma) as Adapter,
  secret: process.env.SECRET as string,
	pages: {
		error: '/not-found',
  	signIn: '/login',
	},
  callbacks: {
    async session({ session, user }) {
      //console.info('session callback', user.id);
      session!.user!.id = user.id;
			//@ts-ignore
      session!.user!.stripeCustomerId = user.stripeCustomerId;
			//@ts-ignore
      session!.user!.isActive = user.isActive;
      return session;
    },
    async signIn({ user, account, profile }) {
      console.info('signIn callback', user.id);
      return true;
    },
    async redirect({ url, baseUrl }) {
			if (!url.startsWith(baseUrl)) {
				console.error('error - base url: ', url);
			}
      return url.startsWith(baseUrl) ? url : baseUrl;
    },
    async jwt({ token, user, account, profile, isNewUser }) {
      console.info('jwt callback', user.id);
      return token;
    }
  },
  logger: {
    error(code, ...message) {
      console.error('Error: ', code, ...message);
    },
    warn(code, ...message) {
      console.warn('Warn:', code, ...message);
    },
/*
    debug(code, ...message) {
      console.debug('Debug: ', code, ...message);
    },
*/
  },
  events: {
    createUser: async ({ user }) => {
      console.info('user created: ', user);

/*
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
        apiVersion: "2023-10-16",
      });

      await stripe.customers.create({
          email: user.email!,
          name: user.name!,
      })
        .then(async (customer) => {

						await prisma.customer.update({
							where: { email: user.email, websiteId },
							data: {
								stripeCustomerId: customer.id
							},
						});

            return prisma.user.update({
              where: { id: user.id },
              data: {
                stripeCustomerId: customer.id,
              },
            });
        });
*/
    },
    signIn: async ({ user }) => {

			/* 
			 * query customers table. 
			 * If user (email+websiteId) doesn't exist,
			 * 	create a new customer. also create a stripe customer
			 * Else just sign in
			 */
      console.info('user signed in: ', user);

			//createSignInUser(user);
			await axios.post(`${process.env.NEXT_PUBLIC_WEBSITE_URL}/api/user/create`, 
					{ user }, 
					{
						headers: {
							'Content-Type': 'application/json'
						}
					});
    },
    signOut: async ({ session }) => {
      console.info('user signed out: ', session);
    },
  }
};

export async function createSignInUser(user) {
			const customer = await prisma.customers.findFirst({
					where : { email: user.email, websiteId }
			});

			if (customer) {
				console.info('customer exists', customer);
				return;
			}

			//@ts-ignore
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
				//@ts-ignore
        apiVersion: "2023-10-16",
      });

			// create a new customer for this website
			await prisma.customers.create({
				data: {
					email: user.email,
					websiteId,
					name: user.name ?? user.email,
				},
			});

			console.info('customer created');
			// create a customer on stripe and update customers table
      await stripe.customers.create({
          email: user.email!,
          name: user.name ?? user.email,
      })
        .then(async (customer) => {

						await prisma.customers.updateMany({
							where: { email: user.email, websiteId },
							data: {
								stripeCustomerId: customer.id
							},
						});

						console.info('stripe customer created');
						// redundant for now, remove later.
						// store stripe customer id only in customers table instead.
            return prisma.user.update({
              where: { id: user.id },
              data: {
                stripeCustomerId: customer.id,
              },
            });
        });
}

declare module 'next-auth' {
  interface Session {
    user: DefaultSession['user'] & {
      id: string;
			stripeCustomerId: string;
    };
  }
}

export async function sendVerificationRequest(params) {

  const { identifier, url, provider, theme } = params
  const { host } = new URL(url)
  // NOTE: You are not required to use `nodemailer`, use whatever you want.
	console.info('sending email...', identifier);
	console.info(`creating transport for: ${provider.server}`);
  const transport = createTransport(provider.server)
	console.info('created transport');
  const result = await transport.sendMail({
    to: identifier,
    from: provider.from,
    subject: `Sign in to ${host}`,
    text: text({ url, host }),
    html: html({ url, host, theme }),
  })
  const failed = result.rejected.concat(result.pending).filter(Boolean)
  if (failed.length) {
    throw new Error(`Email(s) (${failed.join(", ")}) could not be sent`)
  }
}
 
function html(params: { url: string; host: string; theme: any}) {
  const { url, host, theme } = params
 
  const escapedHost = host.replace(/\./g, "&#8203;.")

	const buttonUrl = `${url}`; 
	console.info('sending button url: ', buttonUrl);
  const brandColor = theme.brandColor || "#346df1"
  const color = {
    background: "#f9f9f9",
    text: "#444",
    mainBackground: "#fff",
    buttonBackground: brandColor,
    buttonBorder: brandColor,
    buttonText: theme.buttonText || "#fff",
  }
 
  return `
<body style="background: ${color.background};">
  <table width="100%" border="0" cellspacing="20" cellpadding="0"
    style="background: ${color.mainBackground}; max-width: 600px; margin: auto; border-radius: 10px;">
    <tr>
      <td align="center"
        style="padding: 10px 0px; font-size: 22px; font-family: Helvetica, Arial, sans-serif; color: ${color.text};">
        Sign in to <strong>${escapedHost}</strong>
      </td>
    </tr>
    <tr>
      <td align="center" style="padding: 20px 0;">
        <table border="0" cellspacing="0" cellpadding="0">
          <tr>
            <td align="center" style="border-radius: 5px;" bgcolor="${color.buttonBackground}"><a href="${buttonUrl}"
                target="_blank"
                style="font-size: 18px; font-family: Helvetica, Arial, sans-serif; color: ${color.buttonText}; text-decoration: none; border-radius: 5px; padding: 10px 20px; border: 1px solid ${color.buttonBorder}; display: inline-block; font-weight: bold;">Sign
                in</a></td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td align="center"
        style="padding: 0px 0px 10px 0px; font-size: 16px; line-height: 22px; font-family: Helvetica, Arial, sans-serif; color: ${color.text};">
        If you did not request this email you can safely ignore it.
      </td>
    </tr>
  </table>
</body>
`
}
 
// Email Text body (fallback for email clients that don't render HTML, e.g. feature phones)
function text({ url, host }: { url: string; host: string }) {
  return `Sign in to ${host}\n${url}\n\n`
}
