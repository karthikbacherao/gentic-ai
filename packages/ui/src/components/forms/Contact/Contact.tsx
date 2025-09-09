'use client';
import React from 'react';
import { 
  Box, 
  Button, 
  Typography, 
  Container, 
  Grid, 
  Card, 
  CardContent, 
  Paper, 
  Avatar,
  BoxProps
} from '@mui/material';
import { grey, blue, green, red, purple } from '@mui/material/colors';
import Link from 'next/link';
import { ContactCustomizations } from './customizations';

export interface ContactMethod {
  type: 'phone' | 'email' | 'chat' | 'form';
  title: string;
  description: string;
  value: string;
  icon?: React.ReactNode;
  color?: any;
  actionText?: string;
  href?: string;
}

export interface ContactProps {
  /**
   * The variant of the contact component
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * The title of the contact section
   */
  title?: string;
  /**
   * The main description
   */
  description?: string;
  /**
   * The contact methods to display
   */
  contactMethods: ContactMethod[];
  /**
   * Business name for branding
   */
  businessName?: string;
  /**
   * Whether to show contact cards
   * @default true
   */
  showCards?: boolean;
  /**
   * Whether to center the content
   * @default true
   */
  centered?: boolean;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  title: 'Contact Us',
  description: 'We love to hear directly from our customers. Send us a detailed message with your use case.',
  businessName: 'Gentic',
  showCards: true,
  centered: true,
};

const ContactMethodCard: React.FC<{
  method: ContactMethod;
  customizations: any;
}> = ({ method, customizations }) => {
  const getContactLink = () => {
    switch (method.type) {
      case 'phone':
        return `tel:${method.value}`;
      case 'email':
        return `mailto:${method.value}`;
      case 'chat':
        return method.href || '#';
      case 'form':
        return method.href || '#';
      default:
        return '#';
    }
  };

  const getActionText = () => {
    return method.actionText || (method.type === 'phone' ? 'Call Us' : 
           method.type === 'email' ? 'Email Us' : 
           method.type === 'chat' ? 'Start Chat' : 'Contact Us');
  };

  return (
    <Card
      elevation={customizations.card.elevation}
      sx={{
        ...customizations.card,
        bgcolor: method.color?.[100] || customizations.card.bgcolor,
        border: `2px solid ${method.color?.[300] || '#ddd'}`,
      }}
    >
      <CardContent>
        {method.icon && (
          <Box sx={customizations.iconContainer}>
            {method.icon}
          </Box>
        )}
        <Typography variant="h5" gutterBottom sx={{
          ...customizations.methodTitle,
          color: method.color?.[800] || customizations.methodTitle.color,
        }}>
          {method.title}
        </Typography>
        <Typography variant="body2" sx={{
          ...customizations.methodDescription,
          fontSize: '16px',
        }} gutterBottom>
          {method.description}
        </Typography>
        <Box sx={customizations.contactInfo}>
          <Typography variant="body1">
            {method.type === 'phone' ? 'Phone: ' : 
             method.type === 'email' ? 'Email: ' : ''}
            <Link href={getContactLink()} style={{ textDecoration: 'underline' }}>
              {method.value}
            </Link>
          </Typography>
        </Box>
        <Button 
          href={getContactLink()} 
          component={Link} 
          variant="outlined" 
          sx={{
            ...customizations.actionButton,
            border: `2px solid ${method.color?.[300] || '#ddd'}`,
            color: method.color?.[400] || customizations.actionButton.color,
            background: 'white',
          }}
        >
          {getActionText()}
        </Button>
      </CardContent>
    </Card>
  );
};

export const Contact: React.FC<ContactProps> = (props) => {
  const {
    variant = defaultProps.variant,
    title = defaultProps.title,
    description = defaultProps.description,
    contactMethods,
    businessName = defaultProps.businessName,
    showCards = defaultProps.showCards,
    centered = defaultProps.centered,
    containerSx,
  } = props;

  const customizations = ContactCustomizations[variant] || ContactCustomizations.common;

  return (
    <Box sx={{
      my: 5,
      py: 5,
      px: 2,
      bgcolor: 'white',
      textAlign: centered ? 'center' : 'left',
      ...containerSx,
    }}>
      <Typography variant="h4" gutterBottom sx={customizations.title}>
        {title}
      </Typography>
      <Typography 
        sx={{
          ...customizations.description,
          px: { xs: 0, md: 20 },
          mb: 3,
          fontSize: '18px',
        }}
        variant="body1" 
        gutterBottom
      >
        {description.replace('{businessName}', businessName)}
      </Typography>

      {showCards && (
        <Grid container spacing={4} justifyContent="center">
          {contactMethods.map((method, index) => (
            <Grid item xs={12} sm={6} md={4} key={index}>
              <ContactMethodCard 
                method={method}
                customizations={customizations}
              />
            </Grid>
          ))}
        </Grid>
      )}

      {!showCards && (
        <Box sx={customizations.simpleContact}>
          {contactMethods.map((method, index) => (
            <Box key={index} sx={customizations.simpleContactItem}>
              <Typography variant="body1">
                {method.type === 'phone' ? 'Phone: ' : 
                 method.type === 'email' ? 'Email: ' : `${method.title}: `}
                <Link href={method.type === 'phone' ? `tel:${method.value}` : 
                           method.type === 'email' ? `mailto:${method.value}` : 
                           method.href || '#'} 
                      style={{ textDecoration: 'underline' }}>
                  {method.value}
                </Link>
              </Typography>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
};

Contact.defaultProps = defaultProps;

export default Contact; 