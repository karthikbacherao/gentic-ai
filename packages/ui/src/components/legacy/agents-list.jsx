import React from "react";
import { Grid, Box } from "@mui/material";
import Agent from "./agents";

const AgentList = ({ agents }) => {
  return (
    <Box
      sx={{
        padding: 4,
        minHeight: "100vh",
      }}
    >
      <Grid container spacing={2}>
        {agents.map((agent, index) => (
          <Grid item xs={12} sm={12} md={6} lg={4} key={index}>
            <Agent agent={agent} />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default AgentList;

