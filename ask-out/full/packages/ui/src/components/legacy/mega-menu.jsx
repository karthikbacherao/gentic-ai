import React from "react";
import { Divider, IconButton, Button, Box, Typography, Grid, Card, CardContent } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import Link from 'next/link';
import LinkButton from '@repo/ui/components/LinkButton';

export default function MegaMenu({ handleMenuClose, menu }) {

  return (
    <Box onMouseLeave={() => handleMenuClose()} sx={{ p: 4, background: "linear-gradient(to right, #ddd, #ddd)" }}>
			<Grid container justifyContent="flex-end" sx={{ display: { xs: 'block', md: 'none' } }}>
      <Grid item>
        <IconButton onClick={handleMenuClose} size="small">
          <CloseIcon />
        </IconButton>
      </Grid>
    	</Grid>
      <Grid container spacing={2} alignItems="center">
        <Grid item xs={12} md={4}>
          <Box sx={{ mt: 0, p: 2, borderRadius: 2, boxShadow: 0 }}>
            <Typography variant="h4" gutterBottom textAlign="center">
						{menu.title}
            </Typography>
            <Typography variant="subtitle1" color="textSecondary" textAlign="center">
						{menu.description}
            </Typography>
          </Box>
        </Grid>
				<Divider orientation="vertical" flexItem sx={{ mt: 2 }} />
        <Grid item xs={12} md={7}>
          <Grid container spacing={2} alignItems="center" justifyContent="center" sx={{ mt: 0, py: 1 }}>
            {menu.items.map((product, index) => (
							<Grid container key={index} spacing={0} alignItems="center" justifyContent="center">
              <Grid item xs={12} sm={6} key={product.title} align="center">
                    <LinkButton
											href={product.url}
											target={product.target}
											passHref
                      sx={{
                        background: product.bgcolor,
												width: '200px',
                        color: product.color,
                        borderRadius: 1,
												border: `2px solid ${product.color}`,
                        textAlign: "center",
                        px: 6,
                        mb: 2,
                      }}
                    >
                        {product.title}
                    </LinkButton>
							</Grid>
							<Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" color="textSecondary" textAlign="center">
                      {product.description}
                    </Typography>
										<Divider flexItem sx={{ bgcolor: '#fff', fontWeight: 600, color: '#fff', fontSize: '50px', m: 2, borderBottomWidth: 3 }} />
							</Grid>
              </Grid>
            ))}
          </Grid>
        </Grid>
      </Grid>
    </Box>
  );
}

