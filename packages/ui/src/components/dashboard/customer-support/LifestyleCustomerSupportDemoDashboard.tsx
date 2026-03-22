"use client";

import * as React from "react";
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";

type TabConfig = { id: string; label: string };

interface LifestyleCustomerSupportDemoDashboardProps {
  config: any;
  initialTabId?: string;
  onTabChange?: (tabId: string) => void;
}

function SizeFitTab({ data, accentColor }: { data: any; accentColor: string }) {
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12 }}>
        <Paper sx={{ p: 2.5, borderRadius: 2, boxShadow: 0, border: "1px solid", borderColor: "divider" }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Box
                sx={{
                  height: { xs: 380, md: 520 },
                  borderRadius: 2,
                  bgcolor: "#f0f1f3",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid",
                  borderColor: "divider",
                  overflow: "hidden",
                }}
              >
                {data.product.imageUrl ? (
                  <Box
                    component="img"
                    src={data.product.imageUrl}
                    alt={data.product.imageAlt || data.product.name}
                    sx={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <Typography color="text.secondary">Lifestyle Product Image</Typography>
                )}
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="h5" fontWeight={800}>
                {data.product.name}
              </Typography>
              <Typography variant="h6" color="text.secondary" mt={0.8}>
                {data.product.price}
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={0.6}>
                {data.product.rating}
              </Typography>
              <Divider sx={{ my: 1.6 }} />
              <Typography variant="subtitle2" gutterBottom>
                Size
              </Typography>
              <Stack direction="row" spacing={1} mb={2}>
                {data.product.sizes.map((size: string) => (
                  <Chip key={size} label={size} sx={{ borderRadius: 1.5, fontWeight: 700 }} />
                ))}
              </Stack>
              <Stack spacing={0.8}>
                {data.product.bullets.map((item: string) => (
                  <Typography key={item} variant="body2" color="text.secondary">
                    • {item}
                  </Typography>
                ))}
              </Stack>
              <Stack direction="row" spacing={1.2} mt={2.4}>
                <Button variant="contained" sx={{ borderRadius: 999, bgcolor: accentColor, color: "#1f1f1f", fontWeight: 700 }}>
                  Add to Bag
                </Button>
                <Button variant="outlined" sx={{ borderRadius: 999 }}>
                  Wishlist
                </Button>
              </Stack>
            </Grid>
          </Grid>
        </Paper>
      </Grid>
    </Grid>
  );
}

function WismoTab({ data }: { data: any }) {
  return (
    <Stack spacing={2}>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 2, borderRadius: 2, boxShadow: 0, border: "1px solid", borderColor: "divider", height: "100%" }}>
            <Typography variant="subtitle1" fontWeight={800}>
              Customer Profile
            </Typography>
            <Stack spacing={0.8} mt={1}>
              <Typography variant="body2"><b>Name:</b> {data.profile.name}</Typography>
              <Typography variant="body2"><b>Email:</b> {data.profile.email}</Typography>
              <Typography variant="body2"><b>Tier:</b> {data.profile.tier}</Typography>
              <Typography variant="body2"><b>Wallet Credits:</b> {data.profile.wallet}</Typography>
            </Stack>
            <Divider sx={{ my: 1.5 }} />
            <Typography variant="subtitle2" gutterBottom>
              Open Support Cases
            </Typography>
            <Stack spacing={1}>
              {data.tickets.map((ticket: any) => (
                <Box key={ticket.id} sx={{ p: 1.2, borderRadius: 2, bgcolor: "#fafafa", border: "1px solid", borderColor: "divider" }}>
                  <Typography variant="body2" fontWeight={700}>{ticket.id}</Typography>
                  <Typography variant="body2">{ticket.subject}</Typography>
                  <Chip size="small" label={ticket.status} sx={{ mt: 0.6 }} />
                </Box>
              ))}
            </Stack>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Paper sx={{ p: 2, borderRadius: 2, boxShadow: 0, border: "1px solid", borderColor: "divider", height: "100%" }}>
            <Typography variant="subtitle1" fontWeight={800}>
              Recent Orders
            </Typography>
            <Stack spacing={1} mt={1}>
              {data.recentOrders.map((order: any) => (
                <Box key={order.id} sx={{ p: 1.2, borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" fontWeight={700}>{order.id}</Typography>
                    <Chip
                      label={order.status}
                      size="small"
                      sx={{
                        bgcolor: order.status === "Delayed" ? "#ffebee" : order.status === "Delivered" ? "#e8f5e9" : "#f5f5f5",
                        color: order.status === "Delayed" ? "#d32f2f" : order.status === "Delivered" ? "#2e7d32" : "#616161",
                      }}
                    />
                  </Stack>
                  <Typography variant="body2" color="text.secondary">{order.date} • {order.total}</Typography>
                </Box>
              ))}
            </Stack>
            <Divider sx={{ my: 1.6 }} />
            <Typography variant="subtitle2" gutterBottom>
              Current Order Status
            </Typography>
            <Stack spacing={1}>
              {data.currentOrder.map((row: any) => (
                <Stack key={row.label} direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">{row.label}</Typography>
                  <Typography variant="body2" fontWeight={600}>{row.value}</Typography>
                </Stack>
              ))}
            </Stack>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}>
          <Paper sx={{ p: 2, borderRadius: 2, boxShadow: 0, border: "1px solid", borderColor: "divider", height: "100%" }}>
            <Typography variant="subtitle1" fontWeight={800}>Shipment Progress</Typography>
            <Stack spacing={1} mt={1.2}>
              {data.statusSteps.map((step: any) => (
                <Stack key={step.label} direction="row" spacing={1} alignItems="center">
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      bgcolor:
                        step.status === "done"
                          ? "#2e7d32"
                          : step.status === "active"
                            ? "#d32f2f"
                            : "#bdbdbd",
                    }}
                  />
                  <Typography
                    variant="body2"
                    color={step.status === "active" ? "error.main" : "text.primary"}
                    fontWeight={step.status === "active" ? 700 : 500}
                  >
                    {step.label}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>
    </Stack>
  );
}

function RewardsTab({ config, data, accentColor }: { config: any; data: any; accentColor: string }) {
  const [phoneNumber, setPhoneNumber] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [successMessage, setSuccessMessage] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState("");

  const triggerOutreach = async () => {
    if (!phoneNumber.trim()) {
      setErrorMessage("Phone number is required");
      setSuccessMessage("");
      return;
    }

    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const addRes = await fetch("/api/exotel/add-phone-number", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: phoneNumber.trim(),
          agentId: config.agents?.rewardsOutreach,
        }),
      });
      const addData = await addRes.json();
      if (!addRes.ok) {
        throw new Error(addData?.error || "Failed to map phone number");
      }

      const callRes = await fetch("/api/exotel/create-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: phoneNumber.trim(),
          task: "Lifestyle rewards outreach call: expiring points + store visit booking",
        }),
      });
      const callData = await callRes.json();
      if (!callRes.ok) {
        throw new Error(callData?.error || "Failed to initiate call");
      }

      setSuccessMessage(`Outreach triggered successfully. Call SID: ${callData?.call?.Sid || "initiated"}`);
      setPhoneNumber("");
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to trigger outreach");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 7 }}>
        <Paper sx={{ p: 2.5, borderRadius: 2, boxShadow: 0, border: "1px solid", borderColor: "divider", height: "100%" }}>
          <Typography variant="h6" fontWeight={800}>
            Landmark Rewards Program Outreach
          </Typography>
          <Typography variant="body2" color="text.secondary" mt={0.8}>
            Use this campaign to save expiring loyalty points, increase in-store visits, and offer
            personal shopper assistance through outbound AI calls.
          </Typography>
          <Divider sx={{ my: 1.6 }} />
          <Typography variant="subtitle2" gutterBottom>
            Outreach Instructions
          </Typography>
          <Stack spacing={0.8}>
            {data.instructions.map((line: string) => (
              <Typography key={line} variant="body2" color="text.secondary">
                • {line}
              </Typography>
            ))}
          </Stack>
          <Box sx={{ mt: 2, p: 1.5, borderRadius: 2, bgcolor: alpha(accentColor, 0.12) }}>
            <Typography variant="subtitle2" fontWeight={700}>
              Sample Voice Pitch
            </Typography>
            <Typography variant="body2">{data.samplePitch}</Typography>
          </Box>
        </Paper>
      </Grid>

      <Grid size={{ xs: 12, md: 5 }}>
        <Paper sx={{ p: 2.5, borderRadius: 2, boxShadow: 0, border: "1px solid", borderColor: "divider" }}>
          <Stack direction="row" spacing={1} alignItems="center" mb={1}>
            <Avatar sx={{ bgcolor: alpha(accentColor, 0.25), color: "#333" }}>AI</Avatar>
            <Box>
              <Typography variant="subtitle1" fontWeight={800}>
                Trigger One Outreach Call
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Agent: {config.agents?.rewardsOutreach}
              </Typography>
            </Box>
          </Stack>

          <TextField
            label="Customer Phone Number"
            placeholder="e.g. 9812345678"
            fullWidth
            value={phoneNumber}
            onChange={(event) => setPhoneNumber(event.target.value)}
            disabled={loading}
            sx={{ mt: 1 }}
          />

          <Button
            variant="contained"
            fullWidth
            onClick={triggerOutreach}
            disabled={loading || !phoneNumber.trim()}
            sx={{ mt: 2, borderRadius: 999, bgcolor: accentColor, color: "#1f1f1f", fontWeight: 800 }}
          >
            {loading ? (
              <Stack direction="row" spacing={1} alignItems="center">
                <CircularProgress size={16} />
                <span>Triggering...</span>
              </Stack>
            ) : (
              "Trigger Outbound Call"
            )}
          </Button>

          {errorMessage ? (
            <Alert severity="error" sx={{ mt: 1.5 }}>
              {errorMessage}
            </Alert>
          ) : null}
          {successMessage ? (
            <Alert severity="success" sx={{ mt: 1.5 }}>
              {successMessage}
            </Alert>
          ) : null}
        </Paper>
      </Grid>
    </Grid>
  );
}

export function LifestyleCustomerSupportDemoDashboard({
  config,
  initialTabId,
  onTabChange,
}: LifestyleCustomerSupportDemoDashboardProps) {
  const tabs: TabConfig[] = config.navigation?.tabs || [];
  const accentColor = config.theme?.accentColor || "#ff9800";
  const defaultTab = tabs[0]?.id || "size-fit";
  const [activeTab, setActiveTab] = React.useState<string>(
    tabs.some((tab) => tab.id === initialTabId) ? (initialTabId as string) : defaultTab
  );

  React.useEffect(() => {
    if (initialTabId && tabs.some((tab) => tab.id === initialTabId)) {
      setActiveTab(initialTabId);
    }
  }, [initialTabId, tabs]);

  React.useEffect(() => {
    onTabChange?.(activeTab);
  }, [activeTab, onTabChange]);

  const activeScenario = config.scenarios?.[activeTab];

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: config.theme?.pageBg || "#f7f8fa" }}>
      <AppBar position="static" color="inherit" elevation={0} sx={{ borderBottom: "1px solid", borderColor: "divider" }}>
        <Toolbar sx={{ py: 1.4, px: { xs: 2, md: 3 }, justifyContent: "space-between", gap: 2 }}>
          <Stack direction="row" spacing={1.2} alignItems="center">
            <Avatar sx={{ bgcolor: alpha(accentColor, 0.2), color: "#333", fontWeight: 800 }}>
              {config.brand.logoText}
            </Avatar>
            <Box>
              <Typography variant="h6" fontWeight={800}>
                {config.brand.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {config.header.subtitle}
              </Typography>
            </Box>
          </Stack>
          <Tabs
            value={activeTab}
            onChange={(_, value) => setActiveTab(value)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              "& .MuiTab-root": {
                textTransform: "none",
                minHeight: 40,
                borderRadius: 999,
                mx: 0.5,
                px: 2,
                color: "text.secondary",
                border: "1px solid",
                borderColor: "divider",
              },
              "& .Mui-selected": {
                color: "#1f1f1f !important",
                bgcolor: alpha(accentColor, 0.2),
                borderColor: alpha(accentColor, 0.5),
                fontWeight: 700,
              },
              "& .MuiTabs-indicator": { display: "none" },
            }}
          >
            {tabs.map((tab) => (
              <Tab key={tab.id} value={tab.id} label={tab.label} />
            ))}
          </Tabs>
        </Toolbar>
      </AppBar>

      <Box sx={{ p: { xs: 2, md: 3 } }}>
        <Paper sx={{ p: 2.5, mb: 2.5, borderRadius: 2, boxShadow: 0, border: "1px solid", borderColor: "divider" }}>
          <Typography variant="h5" fontWeight={800}>
            {activeScenario.title}
          </Typography>
          <Typography variant="body1" color="text.secondary" mt={0.5}>
            {activeScenario.problem}
          </Typography>
          <Typography variant="body2" mt={1.4}>
            <Box component="span" sx={{ fontWeight: 700 }}>
              Askable Value:{" "}
            </Box>
            {activeScenario.value}
          </Typography>
        </Paper>

        {activeTab === "size-fit" && <SizeFitTab data={activeScenario.data} accentColor={accentColor} />}
        {activeTab === "wismo-refunds" && <WismoTab data={activeScenario.data} />}
        {activeTab === "rewards-outreach" && (
          <RewardsTab config={config} data={activeScenario.data} accentColor={accentColor} />
        )}
      </Box>
    </Box>
  );
}
