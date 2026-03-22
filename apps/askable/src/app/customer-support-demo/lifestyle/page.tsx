import React, { Suspense } from "react";
import { Box } from "@mui/material";
import LifestyleCustomerSupportDemoPageClient from "./LifestyleCustomerSupportDemoPageClient";

export default function LifestyleCustomerSupportDemoPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        minHeight: "100vh",
        bgcolor: "background.default",
      }}
    >
      <Suspense fallback={null}>
        <LifestyleCustomerSupportDemoPageClient />
      </Suspense>
    </Box>
  );
}
