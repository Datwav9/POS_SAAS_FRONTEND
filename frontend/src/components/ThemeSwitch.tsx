import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

const ThemeSwitch = () => {
  const { theme, toggleTheme } = useTheme();

  console.log('ThemeSwitch renderizado, tema actual:', theme);

  const handleClick = () => {
    console.log('Switch clickeado');
    toggleTheme();
  };

  return (
    <button
      onClick={handleClick}
      className="relative p-2 rounded-xl transition-all duration-300 hover:bg-slate-100 dark:hover:bg-slate-800"
      aria-label="Cambiar tema"
    >
      <div className="relative w-5 h-5">
        <Sun
          className={`absolute inset-0 transition-all duration-300 ${
            theme === 'light' 
              ? 'rotate-0 scale-100 opacity-100' 
              : 'rotate-90 scale-0 opacity-0'
          }`}
          size={20}
        />
        <Moon
          className={`absolute inset-0 transition-all duration-300 ${
            theme === 'dark' 
              ? 'rotate-0 scale-100 opacity-100' 
              : '-rotate-90 scale-0 opacity-0'
          }`}
          size={20}
        />
      </div>
    </button>
  );
};

export default ThemeSwitch;