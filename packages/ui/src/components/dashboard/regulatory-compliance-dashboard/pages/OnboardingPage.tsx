// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import {
  DashboardCard,
  ProgressBar,
  InteractiveChecklist,
  FileUpload,
  Modal,
  TextInput,
} from '../components';
import {
  HelpOutline,
  Download,
  Upload,
  CheckCircle,
  Schedule,
  Business,
  Assignment,
  Description,
  Receipt,
  AccountBalance,
} from '@mui/icons-material';

// Types
export interface RequiredDocument {
  name: string;
  template_url?: string;
  description?: string;
}

export interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in-progress' | 'completed';
  requiredDocs: RequiredDocument[];
  guidance: string;
  dueDate?: string;
  priority: 'high' | 'medium' | 'low';
  category: 'legal' | 'financial' | 'operational' | 'compliance';
}

// Mock data
const onboardingTasks: ChecklistItem[] = [
  {
    id: '1',
    title: 'Registered Office Setup',
    description: 'Establish and verify the registered office address within 30 days of incorporation',
    status: 'pending',
    priority: 'high',
    category: 'legal',
    dueDate: '2024-04-15',
    requiredDocs: [
      {
        name: 'Office Rental Agreement',
        template_url: '/templates/office-rental-agreement.pdf',
        description: 'Signed rental agreement for registered office',
      },
      {
        name: 'Utility Bills',
        description: 'Recent utility bills as proof of address',
      },
      {
        name: 'NOC from Landlord',
        template_url: '/templates/noc-template.pdf',
        description: 'No Objection Certificate from property owner',
      },
    ],
    guidance: 'The registered office must be a physical address where official communications can be received. It cannot be a PO Box. Ensure the address is accessible during business hours.',
  },
  {
    id: '2',
    title: 'Share Subscription Money Receipt & Share Certificate Issuance',
    description: 'Issue share certificates to shareholders within 2 months of allotment',
    status: 'in-progress',
    priority: 'high',
    category: 'financial',
    dueDate: '2024-04-30',
    requiredDocs: [
      {
        name: 'Share Certificate Template',
        template_url: '/templates/share-certificate-template.pdf',
        description: 'Standard share certificate format',
      },
      {
        name: 'Share Allotment Register',
        template_url: '/templates/share-allotment-register.xlsx',
        description: 'Register of share allotments',
      },
      {
        name: 'Board Resolution for Share Allotment',
        template_url: '/templates/board-resolution-share-allotment.pdf',
        description: 'Board resolution approving share allotment',
      },
    ],
    guidance: 'Share certificates must be issued within 2 months of allotment. Each certificate should contain details like certificate number, shareholder name, number of shares, and distinctive numbers.',
  },
  {
    id: '3',
    title: 'First Board Meeting (within 30 days)',
    description: 'Conduct the first board meeting to discuss initial business matters',
    status: 'pending',
    priority: 'high',
    category: 'legal',
    dueDate: '2024-04-20',
    requiredDocs: [
      {
        name: 'Board Meeting Notice',
        template_url: '/templates/board-meeting-notice.pdf',
        description: 'Notice of first board meeting',
      },
      {
        name: 'Board Meeting Minutes',
        template_url: '/templates/board-meeting-minutes.pdf',
        description: 'Minutes of the first board meeting',
      },
      {
        name: 'Attendance Register',
        template_url: '/templates/attendance-register.pdf',
        description: 'Register of directors present',
      },
    ],
    guidance: 'The first board meeting should be held within 30 days of incorporation. Key agenda items include appointment of key managerial personnel, opening of bank accounts, and initial business planning.',
  },
  {
    id: '4',
    title: 'First Auditor Appointment (Form ADT-1)',
    description: 'Appoint the first auditor and file Form ADT-1 with ROC',
    status: 'pending',
    priority: 'medium',
    category: 'compliance',
    dueDate: '2024-05-15',
    requiredDocs: [
      {
        name: 'Auditor Consent Letter',
        template_url: '/templates/auditor-consent-letter.pdf',
        description: 'Written consent from the auditor',
      },
      {
        name: 'Board Resolution for Auditor Appointment',
        template_url: '/templates/board-resolution-auditor.pdf',
        description: 'Board resolution appointing auditor',
      },
      {
        name: 'Auditor Eligibility Certificate',
        description: 'Certificate confirming auditor eligibility',
      },
    ],
    guidance: 'The first auditor must be appointed within 30 days of incorporation. The auditor will hold office until the conclusion of the first AGM. Form ADT-1 must be filed within 15 days of appointment.',
  },
  {
    id: '5',
    title: 'Commencement of Business (Form INC-20A)',
    description: 'File declaration of commencement of business with ROC',
    status: 'pending',
    priority: 'high',
    category: 'compliance',
    dueDate: '2024-06-15',
    requiredDocs: [
      {
        name: 'Bank Statement',
        description: 'Bank statement showing paid-up capital',
      },
      {
        name: 'Directors Declaration',
        template_url: '/templates/directors-declaration.pdf',
        description: 'Declaration by directors about business commencement',
      },
      {
        name: 'Verification of Registered Office',
        description: 'Proof of registered office verification',
      },
    ],
    guidance: 'Form INC-20A must be filed within 180 days of incorporation. The company cannot commence business until this form is filed. Ensure all directors have subscribed to shares.',
  },
  {
    id: '6',
    title: 'GST Registration (if applicable)',
    description: 'Register for GST if annual turnover exceeds ₹20 lakhs',
    status: 'pending',
    priority: 'medium',
    category: 'compliance',
    dueDate: '2024-07-15',
    requiredDocs: [
      {
        name: 'PAN Card',
        description: 'Permanent Account Number of the company',
      },
      {
        name: 'Bank Account Details',
        description: 'Bank account statement and cancelled cheque',
      },
      {
        name: 'Business Registration Documents',
        description: 'Certificate of incorporation and other business documents',
      },
      {
        name: 'Address Proof',
        description: 'Proof of business address',
      },
    ],
    guidance: 'GST registration is mandatory if your annual turnover exceeds ₹20 lakhs (₹10 lakhs for special category states). Apply within 30 days of becoming liable for registration.',
  },
];

export default function OnboardingPage() {
  const theme = useTheme();
  const [checklistItems, setChecklistItems] = React.useState<ChecklistItem[]>(onboardingTasks);
  const [expandedItem, setExpandedItem] = React.useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = React.useState<Record<string, File[]>>({});
  const [showHelpModal, setShowHelpModal] = React.useState(false);

  // Calculate progress
  const completedItems = checklistItems.filter(item => item.status === 'completed').length;
  const totalItems = checklistItems.length;
  const progressPercentage = Math.round((completedItems / totalItems) * 100);

  // Handle item status change
  const handleItemStatusChange = (itemId: string, newStatus: 'pending' | 'in-progress' | 'completed') => {
    setChecklistItems(prev => 
      prev.map(item => 
        item.id === itemId ? { ...item, status: newStatus } : item
      )
    );
  };

  // Handle item expansion
  const handleItemExpand = (itemId: string) => {
    setExpandedItem(expandedItem === itemId ? null : itemId);
  };

  // Handle file upload
  const handleFileUpload = (itemId: string, files: File[]) => {
    setUploadedFiles(prev => ({
      ...prev,
      [itemId]: files,
    }));
  };

  // Handle template download
  const handleTemplateDownload = (templateUrl: string, fileName: string) => {
    // In a real app, this would trigger a download
    console.log(`Downloading template: ${fileName} from ${templateUrl}`);
    // For demo purposes, we'll just show an alert
    alert(`Downloading ${fileName}...`);
  };

  // Get category icon
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'legal':
        return <Description />;
      case 'financial':
        return <Receipt />;
      case 'operational':
        return <Business />;
      case 'compliance':
        return <Assignment />;
      default:
        return <CheckCircle />;
    }
  };

  // Get priority color
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'error';
      case 'medium':
        return 'warning';
      case 'low':
        return 'success';
      default:
        return 'default';
    }
  };

  return (
    <Box sx={{ width: '100%', p: 3 }}>
      {/* Page Header */}
      <Typography
        variant="h4"
        component="h1"
        sx={{
          fontSize: theme.sizing === 'dense' ? '1.5rem' : theme.sizing === 'compact' ? '1.25rem' : '2rem',
          fontWeight: 700,
          mb: 3,
          color: 'text.primary',
        }}
      >
        Post-Incorporation Onboarding
      </Typography>

      {/* Progress Section */}
      <DashboardCard
        title="Onboarding Progress"
        subtitle={`${completedItems} of ${totalItems} tasks completed`}
        sx={{ mb: 3 }}
      >
        <Stack spacing={3}>
          <ProgressBar
            value={progressPercentage}
            label="Overall Progress"
            showPercentage
            color="primary"
            size="large"
          />
          <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
            <Box sx={{ textAlign: 'center', flex: 1, minWidth: 120 }}>
              <Typography variant="h4" color="primary.main" fontWeight="bold">
                {completedItems}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Completed
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center', flex: 1, minWidth: 120 }}>
              <Typography variant="h4" color="warning.main" fontWeight="bold">
                {checklistItems.filter(item => item.status === 'in-progress').length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                In Progress
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center', flex: 1, minWidth: 120 }}>
              <Typography variant="h4" color="text.secondary" fontWeight="bold">
                {checklistItems.filter(item => item.status === 'pending').length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Pending
              </Typography>
            </Box>
          </Stack>
        </Stack>
      </DashboardCard>

      {/* Interactive Checklist */}
      <DashboardCard
        title="Onboarding Checklist"
        subtitle="Complete these tasks to ensure compliance after incorporation"
        headerAction={
          <Button
            variant="outlined"
            size="small"
            startIcon={<HelpOutline />}
            onClick={() => setShowHelpModal(true)}
          >
            Need Help?
          </Button>
        }
      >
        <InteractiveChecklist
          title="Onboarding Tasks"
          items={checklistItems.map(item => ({
            id: item.id,
            title: item.title,
            description: item.description,
            category: item.category === 'legal' ? 'incorporation' : 
                     item.category === 'financial' ? 'roc' : 
                     item.category === 'operational' ? 'meeting' : 
                     item.category === 'compliance' ? 'tax' : 'other',
            priority: item.priority,
            status: item.status === 'completed' ? 'completed' : 
                   item.status === 'in-progress' ? 'in_progress' : 'pending',
            dueDate: item.dueDate ? new Date(item.dueDate) : undefined,
            notes: item.guidance,
          }))}
          onItemToggle={(itemId, completed) => {
            const newStatus = completed ? 'completed' : 'pending';
            handleItemStatusChange(itemId, newStatus);
          }}
          variant="detailed"
          showProgress={false}
        />
      </DashboardCard>

      {/* Help Modal */}
      <Modal
        open={showHelpModal}
        onClose={() => setShowHelpModal(false)}
        title="Need Help with Onboarding?"
        maxWidth="md"
      >
        <Stack spacing={3}>
          <Typography variant="body1">
            Our AI Assistant is here to help you complete your post-incorporation tasks efficiently.
          </Typography>
          
          <Typography variant="h6" fontWeight={600}>
            How we can help:
          </Typography>
          
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              • <strong>Document Guidance:</strong> Get step-by-step instructions for each task
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • <strong>Template Assistance:</strong> Help with filling out required forms
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • <strong>Compliance Check:</strong> Verify your submissions meet regulatory requirements
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • <strong>Deadline Management:</strong> Get reminders and priority recommendations
            </Typography>
          </Stack>

          <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
            <Button
              variant="contained"
              onClick={() => {
                setShowHelpModal(false);
                // In a real app, this would open the AI chat interface
                console.log('Opening AI chat interface');
              }}
            >
              Chat with AI Assistant
            </Button>
            <Button
              variant="outlined"
              onClick={() => setShowHelpModal(false)}
            >
              Close
            </Button>
          </Stack>
        </Stack>
      </Modal>
    </Box>
  );
} 