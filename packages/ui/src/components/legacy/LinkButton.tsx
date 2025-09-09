'use client'
import { useState } from "react";
import Link from "next/link";
import { Button, CircularProgress } from "@mui/material";

const LinkButton = ({ href, prefetch=true, children, ...props }) => {
  const [loading, setLoading] = useState(false);

  const handleClick = () => {
    setLoading(true);
  };

  return (
    <Link href={href} passHref prefetch={prefetch}>
      <Button onClick={handleClick} {...props} disabled={loading}>
        {loading ? <CircularProgress size={24} /> : children}
      </Button>
    </Link>
  );
};

export default LinkButton;
