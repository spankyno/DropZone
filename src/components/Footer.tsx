import React from 'react';
import { ExternalLink, Info, BookOpen, Layers, Mail, Shield } from 'lucide-react';

interface FooterProps {
  onOpenAbout: () => void;
  onOpenPrivacy: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenAbout, onOpenPrivacy }) => {
  return (
    <footer className="w-full border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#090a0f] py-6 mt-auto z-10 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center justify-center gap-6 font-medium text-slate-600 dark:text-slate-400">
          <button
            onClick={onOpenAbout}
            className="flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 transition"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Acerca de</span>
          </button>

          <a
            href="https://aitorsanchez.pages.dev/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Blog</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </a>

          <a
            href="https://aitorhub.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 transition"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Aitor Hub</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </a>

          <a
            href="https://aitorsanchez.pages.dev/contacto/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 transition"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Contacto</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </a>

          <button
            onClick={onOpenPrivacy}
            className="flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 transition"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Privacidad</span>
          </button>
        </div>

        <div className="text-slate-500 text-center md:text-right font-mono text-[11px]">
          Autor: Aitor Sánchez Gutiérrez. © 2026 - Todos los derechos reservados.
        </div>
      </div>
    </footer>
  );
};
