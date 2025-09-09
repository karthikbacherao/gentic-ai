import React, { useState } from 'react';
import { Tabs, Tab, Box, Typography } from '@mui/material';
import { redirect, usePathname } from 'next/navigation';

const TabsBar = ({ tabs, title }) => {
  const pathname = usePathname();
  const [selectedTab, setSelectedTab] = useState(
    tabs.findIndex((tab) => tab.url === pathname)
  );

  const handleTabChange = (event, newValue) => {
    setSelectedTab(newValue);
    redirect(tabs[newValue].url);
  };

  return (
    <Box sx={{ width: '100%', padding: '1px', border: '1px solid #ccc', borderRadius: '8px', backgroundColor: '#f9f9f9' }}>
      <Typography variant="h6" sx={{ marginBottom: '16px', fontWeight: 'bold', color: '#333' }}>
        {title}
      </Typography>
      <Tabs
        value={selectedTab}
        onChange={handleTabChange}
        TabIndicatorProps={{ style: { display: 'none' } }}
        sx={{
          display: 'flex',
          justifyContent: 'flex-start',
          '& .MuiTab-root': {
            textTransform: 'none',
            padding: '8px 16px',
            marginRight: '8px',
            borderRadius: '16px',
            border: '2px solid #000',
            fontWeight: 'bold',
            minWidth: '100px',
            textAlign: 'center',
            transition: 'all 0.3s ease',
            backgroundColor: '#fff',
            color: '#000',
            '&:hover': {
              backgroundColor: '#f0f0f0',
            },
          },
          '& .Mui-selected': {
            backgroundColor: '#d0e6fd',
            borderColor: '#1976d2',
            color: '#1976d2',
          },
        }}
      >
        {tabs.map((tab, index) => (
          <Tab
            key={index}
            label={tab.name}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          />
        ))}
      </Tabs>
    </Box>
  );
};

export default TabsBar;

// Example Usage
// import { Home as HomeIcon, Task as TaskIcon, DoneAll as CompletedIcon } from '@mui/icons-material';

// const tabs = [
//   { name: 'New Task', url: '/tasks/create' },
//   { name: 'All Tasks', url: '/tasks/all' },
//   { name: 'Completed Tasks', url: '/tasks/completed' },
// ];

// const App = () => {
//   return <TabsBar tabs={tabs} title="Tasks" />;
// };

// export default App;
