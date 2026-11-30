import React from 'react';
import { X, Shield, Mail, Globe, ExternalLink } from 'lucide-react';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* Glow backdrop */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white shadow-lg">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Política de Privacidad</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Última actualización: 25/11/2026</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/5 space-y-2">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">1. Responsable del tratamiento</h4>
            <p>El responsable del tratamiento de los datos personales es:</p>
            <p className="font-semibold text-slate-900 dark:text-white">Aitor Sánchez Gutiérrez</p>
            <div className="flex flex-col sm:flex-row gap-4 pt-1">
              <a href="mailto:blog.cottage627@passinbox.com" className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:underline">
                <Mail className="w-4 h-4" />
                <span>blog.cottage627@passinbox.com</span>
              </a>
              <a href="https://aitorsanchez.pages.dev/contacto" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:underline">
                <Globe className="w-4 h-4" />
                <span>aitorsanchez.pages.dev/contacto</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">2. Datos que recogemos</h4>
            <p>
              Cuando visitas este sitio web, se recoge información mediante el script de analítica privada alojado en Cloudflare Workers: Dirección IP, navegador y sistema operativo (extraídos del User-Agent), URL de la página visitada, fecha y hora de la visita, e identificador de sesión generado a partir de un hash (SHA-256).
            </p>
            <p className="text-slate-500 italic">
              No se recogen nombres, correos electrónicos ni información identificativa directa, salvo que el usuario la facilite voluntariamente.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">3. Finalidad y base legal</h4>
            <p>
              Los datos se tratan exclusivamente con finalidades estadísticas y de mejora de la experiencia de usuario, basándose en el <strong>interés legítimo</strong> (artículo 6.1.f del RGPD). No se utilizan con fines publicitarios ni se venden a terceros.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">4. Conservación y destinatarios</h4>
            <p>
              Los datos se conservan durante un máximo de 24 meses y se almacenan en la infraestructura de <strong>Cloudflare, Inc.</strong> con plenas garantías conforme al RGPD.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">5. Derechos de los interesados</h4>
            <p>
              Puedes ejercer tus derechos de acceso, rectificación, supresión y portabilidad enviando un correo a <a href="mailto:blog.cottage627@passinbox.com" className="text-blue-500 underline">blog.cottage627@passinbox.com</a>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
