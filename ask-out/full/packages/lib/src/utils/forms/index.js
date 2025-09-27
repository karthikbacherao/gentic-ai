// formLibrary.js
import React, { useState } from 'react';
import { Paper, TextField, Button, Select, MenuItem, FormControl, InputLabel, FormHelperText } from '@mui/material';
import { useConfigStore } from '@repo/lib/hooks/useConfigStore';
import serverLogger from '@repo/lib/loggly/server';

// Form Library Core Functions
export function createFormHandler({ fields, customComponents, onSubmit, validateOnChange, configStoreType = 'prisma' }) {
  const useFormHandler = () => {
    const [formState, setFormState] = useState(
      fields.reduce((acc, field) => {
        acc[field.name] = field.defaultValue || '';
        return acc;
      }, {})
    );

    const [errors, setErrors] = useState({});
    const configStore = useConfigStore(configStoreType);

    const validateField = (name, value) => {
      if (validateOnChange && validateOnChange[name]) {
        const error = validateOnChange[name](value);
        setErrors((prev) => ({ ...prev, [name]: error }));
        return error;
      }
      return null;
    };

    const handleChange = (name, value) => {
      setFormState((prev) => ({ ...prev, [name]: value }));
      validateField(name, value);
    };

    const handleSubmit = async (event) => {
      event.preventDefault();
      const validationErrors = {};

			fields.forEach(({ name, required, validation }) => {
    		const value = formState[name];
    		if (required && !value) {
    		  validationErrors[name] = `${name} is required`;
    		} else if (validation) {
    		  const error = validation(value);
    		  if (error) validationErrors[name] = error;
    		}
  		});
/*
      fields.forEach(({ name }) => {
        const error = validateField(name, formState[name]);
        if (error) validationErrors[name] = error;
      });
*/

      if (Object.keys(validationErrors).length === 0) {
        try {
          if (onSubmit) onSubmit(formState);
        } catch (error) {
          console.error('Error saving form data:', error);
        }
      } else {
        setErrors(validationErrors);
      }
    };

    return { formState, handleChange, handleSubmit, errors };
  };

  return useFormHandler;
}

// Default Form Component
export default function Form({ fields, useFormHandler, customComponents = {}, showSubmitButton = true }) {
  const { formState, handleChange, handleSubmit, errors } = useFormHandler();

  return (
    <form onSubmit={handleSubmit}>
      {fields.map((field) => {
        const CustomComponent = field.renderFieldFn || customComponents[field.name];
        return (
          <div key={field.name} style={{ marginBottom: '16px' }}>
            {CustomComponent ? (
              <CustomComponent
                field={field}
                value={formState[field.name]}
                onChange={(value) => handleChange(field.name, value)}
                error={!!errors[field.name]}
                helperText={errors[field.name] || field.helperText}
              />
            ) : field.type === 'select' ? (
              <FormControl fullWidth error={!!errors[field.name]}>
                <InputLabel id={`${field.name}-label`}>{field.label}</InputLabel>
                <Select
                  id={field.name}
                  value={formState[field.name]}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  aria-labelledby={`${field.name}-label`}
                  placeholder={field.placeholder}
                >
                  {field.options.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
                <FormHelperText>{errors[field.name] || field.helperText}</FormHelperText>
              </FormControl>
            ) : (
              <TextField
                id={field.name}
                label={field.label}
                type={field.type}
                value={formState[field.name]}
                onChange={(e) => handleChange(field.name, e.target.value)}
                error={!!errors[field.name]}
                helperText={errors[field.name] || field.helperText}
                fullWidth
                aria-label={field.label}
                placeholder={field.placeholder}
              />
            )}
          </div>
        );
      })}
			{ 
				showSubmitButton && 
      	<Button type="submit" variant="contained">
      	  Submit
      	</Button>
			}
    </form>
  );
}
