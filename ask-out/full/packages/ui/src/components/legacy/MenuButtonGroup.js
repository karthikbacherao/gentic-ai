'use client';
import React, { useState } from 'react';
import { Box, Button, ButtonGroup } from '@mui/material';
import PropTypes from 'prop-types';
import { usePathname } from 'next/navigation'

export default function MenuButtonGroup ({ menu }) {

  const [selectedLink, setSelectedLink] = useState(menu[0].url);
	const pathname = usePathname();

  const handleButtonClick = (url) => {
    setSelectedLink(url);
  };

  return (
		<Box sx={{ display: { xs: 'block', sm: 'none' }, bgcolor: '#fff', mb: 1, marginTop: '5px' }}>
    <Box
      sx={{
        display: 'flex',
        overflowX: 'auto',
        whiteSpace: 'nowrap',
        padding: '10px',
        '&::-webkit-scrollbar': {
          display: 'none',
        },
        msOverflowStyle: 'none',
        scrollbarWidth: 'none',
      }}
    >
      <ButtonGroup variant="outlined" aria-label="outlined button group">
        {menu.map((item, index) => (
          <Button
            key={index}
            href={item.url}
            variant={pathname === item.url ? 'contained' : 'outlined'}
            onClick={() => handleButtonClick(item.url)}
						startIcon={item.icon}
            sx={{ marginRight: '5' }}
          >
            {item.name}
          </Button>
        ))}
      </ButtonGroup>
    </Box>
		</Box>
  );
};

