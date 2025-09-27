'use client';
import { TextField, Button, Select, MenuItem, FormControl, InputLabel, FormHelperText } from '@mui/material';
import serverLogger from '@repo/lib/loggly/server';
import settings from 'settings/config';
import Form, { createFormHandler } from '@repo/lib/utils/forms';

const SettingsForm = ({ session, saveConfig }) => {

  const fields = [
    { 
			name: 'username', 
			label: 'Username', 
			type: 'text', 
			defaultValue: '', 
			placeholder: 'Enter your username', 
			helperText: 'Your unique username.', 
			required: true,
			validation: (val) => (!val ? 'Required' : null) 
		},
    { 
			name: 'email', 
			label: 'Email', 
			type: 'email', 
			defaultValue: '', 
			placeholder: 'Enter your email', 
			helperText: `We'll never share your email.`, 
			required: true,
      validate: (value) =>
        !value
          ? "Email is required"
          : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
          ? "Invalid email address"
          : null,
    },
    {
      name: 'role',
      label: 'Role',
      type: 'select',
      placeholder: 'Select a role',
      helperText: 'Choose the role that best describes you.',
			required: true,
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'User', value: 'user' },
      ],
    },
    {
      name: 'customField',
      label: 'Custom Field',
      type: 'text',
      placeholder: 'Enter custom data',
      helperText: 'Provide additional information here.',
      renderFieldFn: ({ field, value, onChange, error, helperText }) => (
        <TextField
          id={field.name}
          label={field.label + ' (Custom)'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          error={!!error}
          helperText={helperText}
          fullWidth
          placeholder={field.placeholder}
        />
      ),
    },
  ];

  const handleSubmit = async (formData) => {
    try {
			serverLogger.info('submitting form - ', formData);
      await saveConfig(settings.configStoreTenantId, 
				session.user.id, "formData", JSON.stringify(formData));
      serverLogger.info("Form submitted successfully");
    } catch (error) {
			serverLogger.error(error);
      alert("Error submitting form");
    }
  };

  const useFormHandler = createFormHandler({
    fields,
    onSubmit: handleSubmit,
    validateOnChange: {
      username: (val) => (!val ? 'Username is required' : null),
      email: (val) => (!val.includes('@') ? 'Email is invalid' : null),
    },
  });

  return <Form fields={fields} useFormHandler={useFormHandler} />;
};

export default SettingsForm;
