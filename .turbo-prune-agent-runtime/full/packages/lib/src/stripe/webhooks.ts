import Stripe from "stripe";
import prisma from "@repo/database";
import { Buffer } from "node:buffer";
import {NextApiRequest, NextApiResponse} from 'next';

// @ts-ignore
import serverLogger from '@repo/lib/loggly/server';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  // https://github.com/stripe/stripe-node#configuration
	//@ts-ignore
  apiVersion: "2023-10-16",
});

const webhookSecret: string = process.env.STRIPE_WEBHOOK_SECRET!;

const webhookHandler = async (req, res) => {

	console.log('received webhook');
	serverLogger.info('received webhook');

	if (req.method !== "POST") {
  	res.setHeader("Allow", "POST");
	 	res.status(405).end("Method Not Allowed");
		return;
	}

	const buf = await buffer(req);
	const sig = req.headers["stripe-signature"];
	let event;

	var eventData;
  try {
    event = stripe.webhooks.constructEvent(buf, sig, webhookSecret);

  	console.log("✅ Success:", event.id);
		console.log("received event: ", event.type);
		console.log(event);

  	switch (event.type) {
  	  case "customer.subscription.created":
  				eventData = event.data.object as Stripe.Subscription;

					await prisma.customers.update({
  	      				where: {
  	      				  stripeCustomerId: eventData.customer as string,
  	      				},
  	      				data: {
									//@ts-ignore
  	      				  isActive: true,
  	      				},
  	    				});

					// remove later
					await prisma.user.update({
  	      				where: {
  	      				  stripeCustomerId: eventData.customer as string,
  	      				},
  	      				data: {
										//@ts-ignore
  	      				  isActive: true,
  	      				},
  	    				});
				break;
			case "customer.subscription.deleted":
  				eventData  = event.data.object as Stripe.Subscription;
					await prisma.customers.update({
  	      				where: {
  	      				  stripeCustomerId: eventData.customer as string,
  	      				},
  	      				data: {
										//@ts-ignore
  	      				  isActive: false,
  	      				},
  	    				});

					// remove later. updating customers should be sufficient
					await prisma.user.update({
  	      				where: {
  	      				  stripeCustomerId: eventData.customer as string,
  	      				},
  	      				data: {
										//@ts-ignore
  	      				  isActive: false,
  	      				},
  	    				});

  	    break;
			case "invoice.paid":
  				eventData = event.data.object as Stripe.Invoice;
					console.log('updating user subscription for id:', eventData.customer);
					var count = 0;
  				switch (eventData.amount_paid) {
						case 99:
							count = 100;
							break;
						case 999:
							count = 2500;
							break;
						case 9999:
							count = 100000;
							break;
						default: 
							console.log('Error: unknown invoice amount', eventData);
							count = 0;
					}

					await prisma.customers.update({
  	      				where: {
  	      				  stripeCustomerId: eventData.customer as string,
  	      				},
  	      				data: {
										//@ts-ignore
  	      				  isActive: true,
										//@ts-ignore
										credits: {increment: count }
  	      				}
								});

					// remove later. just keep customers table up to date.	
					await prisma.user.update({
  	      				where: {
  	      				  stripeCustomerId: eventData.customer as string,
  	      				},
  	      				data: {
										//@ts-ignore
  	      				  isActive: true,
										//@ts-ignore
										credits: {increment: count }
  	      				}
								});
				break;

  	  default:
  	    console.warn(`🤷‍♀️ Unhandled event type: ${event.type}`);
  	    break;
  	}

  	// Return a response to acknowledge receipt of the event.
		res.json({ received: true });

  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    // On error, log and return the error message.
    if (err! instanceof Error) console.log(err);
    console.log(`❌ Error message: ${errorMessage}`);
	 	res.status(400).send(`Webhook Error: ${err.message}`);
  }
};

export const config = {
  api: {
    bodyParser: false,
  },
};

const buffer = (req) => {
  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];

    req.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });

    req.on('end', () => {
      resolve(Buffer.concat(chunks));
    });

    req.on('error', reject);
  });
};

export default webhookHandler;
