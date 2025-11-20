import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'outline' | 'stone';
  size?: 'sm' | 'md' | 'lg';
}

const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'stone', 
  size = 'md', 
  className = '', 
  ...props 
}) => {
  // Minecraft Button Styles
  // We use box-shadows to simulate the heavy 3D bevel
  const baseStyles = "font-minecraft relative font-medium uppercase tracking-wider transition-none active:translate-y-1 active:shadow-none flex items-center justify-center";
  
  const variants = {
    primary: "bg-mc-diamond text-mc-bg border-2 border-black shadow-mc-btn hover:bg-[#7DF9F6]", // Diamond
    secondary: "bg-mc-gold text-mc-bg border-2 border-black shadow-mc-btn hover:bg-[#FFCC33]", // Gold
    success: "bg-mc-emerald text-mc-bg border-2 border-black shadow-mc-btn hover:bg-[#77FF77]", // Emerald
    danger: "bg-mc-redstone text-white border-2 border-black shadow-mc-btn hover:bg-[#FF7777]", // Redstone
    stone: "bg-mc-panel text-mc-text border-2 border-black shadow-mc-btn hover:bg-[#DCDCDC]", // Standard GUI Button
    outline: "bg-[#000000]/50 text-white border-2 border-white/50 hover:border-white hover:bg-[#000000]/70" // Transparent/Glass
  };

  const sizes = {
    sm: "px-2 py-1 text-lg",
    md: "px-6 py-2 text-2xl",
    lg: "px-8 py-4 text-3xl w-full"
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className} disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:grayscale`}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;