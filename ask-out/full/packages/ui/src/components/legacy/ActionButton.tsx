'use client'
import { useState } from "react";
import { Button, CircularProgress } from "@mui/material";

const ActionButton = ({ onClickHandler, children, ...props }) => {
  const [loading, setLoading] = useState(false);

  const handleClick = async (event) => {
    setLoading(true);
		const resp = await onClickHandler(event);
		console.log(resp);
		if (resp.status === 400) {
			setLoading(false);
		}
  };

  return (
		<Button onClick={handleClick} {...props} disabled={loading}>
   		{loading ? <CircularProgress size={24} /> : children}
		</Button>
  );
};

export default ActionButton;
