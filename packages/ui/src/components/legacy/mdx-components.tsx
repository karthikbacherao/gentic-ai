'use client';
import Image from "next/image"
import { useMDXComponent } from "next-contentlayer/hooks"
import Typography from '@mui/material/Typography';
import SyntaxHighlighter from 'react-syntax-highlighter';
import Box from '@mui/material/Box';
import { FC, ReactNode } from "react";
import { Code } from "@mui/material";
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from "@mui/material";

const MDXTable: FC<{ children: ReactNode }> = ({ children }) => {
  return (
    <TableContainer component={Paper} sx={{ margin: "20px 0", borderRadius: "8px", overflowX: "auto" }}>
      <Table>{children}</Table>
    </TableContainer>
  );
};

const MDXTableRow: FC<{ children: ReactNode }> = ({ children }) => <TableRow>{children}</TableRow>;

const MDXTableHeadCell: FC<{ children: ReactNode }> = ({ children }) => (
  <TableCell sx={{ fontWeight: "bold", backgroundColor: "#f5f5f5" }}>{children}</TableCell>
);

const MDXTableCell: FC<{ children: ReactNode }> = ({ children }) => <TableCell>{children}</TableCell>;

// Custom inline code component
const InlineCode: FC<{ children: ReactNode }> = ({ children }) => {
  return (
    <Typography
      component="code"
      sx={{
        backgroundColor: "rgba(27,31,35,0.05)",
        padding: "2px 5px",
        borderRadius: "4px",
        fontSize: "0.95em",
        fontFamily: "monospace",
      }}
    >
      {children}
    </Typography>
  );
};

// Custom preformatted code block
const PreCode: FC<{ children?: ReactNode }> = ({ children }) => {
  return (
    <pre
      style={{
        backgroundColor: "#282c34",
        color: "#abb2bf",
        padding: "1rem",
        borderRadius: "8px",
        overflowX: "auto",
        fontSize: "0.9em",
      }}
    >
      {children}
    </pre>
  );
};

const tableStyles = `
    	table {
    	  width: 100%;
    	  border-collapse: collapse;
    	}
    	th, td {
    	  border: 1px solid black;
    	  padding: 8px;
    	  text-align: left;
    	}
`;

const TableComponent = (props) => {
 	return (
		<table style={{border: '1px solid black'}} {...props}>
		{props.children}
		</table>
	);
}

const CodeComponent = ({ children }) => {

  const codeString = '(num) => num + 1';
  return (
    <Box justifyContent="center" alignItems="center">
    <Box maxWidth="100%">
    <SyntaxHighlighter language="javascript" wrapLines={true} wrapLongLines={true}>
		{children}
    </SyntaxHighlighter>
    </Box>
    </Box>
  );
};

function TypographyBody({children}) {
 return (
    <Typography variant="paragraph" >
		{children}
    </Typography>
 );
};

function TypographyH1({ children }) {
 return (
    <Typography variant="h1" fontWeight="400" sx={{ color: '#000', fontSize: '28px' }} my={2}>
		{children}
    </Typography>
 );
};

function TypographyH2({children}) {
 return (
    <Typography variant="h2" fontSize="20px" fontWeight="500" my={2}>
		{children}
    </Typography>
 );
};

function TypographyH3({children}) {
 return (
    <Typography variant="h3" fontSize="18px" my={1}>
		{children}
    </Typography>
 );
};

function CodeContent({children}) {
 return (
    <CodeComponent>
		{children}
    </CodeComponent>
 );
}

const components = {
 h1: TypographyH1,
 h2: TypographyH2,
 h3: TypographyH3,
 //pre: (props) => { return ( <pre>{props.children}</pre> ); },
 code: InlineCode,
 pre: PreCode,
 Image,
 table: MDXTable,
 th: MDXTableHeadCell,
 td: MDXTableCell,
 tr: MDXTableRow,
}; 

interface MdxProps {
  code: string
}

export function Mdx({ code }: MdxProps) {
  const Component = useMDXComponent(code)

  return <Component components={components} />
}
