import React from 'react';
import { X, ShieldCheck, Zap, Lock, Cpu, Globe, Code, Layers, HelpCircle, Server, Wifi } from 'lucide-react';
import { ModalShell } from './ModalShell';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {

  return (
    <ModalShell isOpen={isOpen} onClose={onClose} titleId="about-modal-title" descriptionId="about-modal-desc" maxWidthClass="max-w-3xl">
        {/* Glow backdrop */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <h3 id="about-modal-title" className="text-xl font-extrabold text-slate-900 dark:text-white">Acerca de Drop Zone</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Plataforma P2P privada y de ultra alto rendimiento</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hero image — full image visible, modest size */}
        <div className="mb-6 flex justify-center">
          <div className="w-full max-w-md rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-lg bg-slate-100 dark:bg-slate-950/50">
            <picture>
              <source srcSet="/og-image.webp" type="image/webp" />
              <img
                src="/og-image.jpg"
                alt="DropZone — Comparte archivos. Directo. Privado. Transferencia cifrada P2P entre dispositivos."
                width={1200}
                height={630}
                className="w-full h-auto object-contain object-center max-h-[160px] sm:max-h-[200px]"
                loading="lazy"
                decoding="async"
              />
            </picture>
          </div>
        </div>


          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-sm text-slate-700 dark:text-slate-300">
            <p className="font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Cifrado de extremo a extremo (WebRTC)
            </p>
            <p className="text-xs leading-relaxed opacity-90">
              Los archivos viajan cifrados con <strong>DTLS/SRTP</strong> entre tu dispositivo y el del destinatario.
              El servidor solo ayuda a <em>encontraros</em> (señalización); <strong>no ve ni guarda el contenido</strong>.
              No hace falta definir una clave manual: los navegadores negocian certificados efímeros automáticamente.
              Una clave de sala opcional sería una capa extra de aplicación; no es necesaria para el cifrado de transporte.
            </p>
          </div>

        <div className="space-y-6 text-slate-700 dark:text-slate-300">
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-500" />
              <span>¿Qué es Drop Zone?</span>
            </h4>
            <p className="text-xs sm:text-sm leading-relaxed">
              Drop Zone es una aplicación web moderna para compartir archivos de forma privada, rápida y sin complicaciones entre diferentes dispositivos. Sin necesidad de registrar cuentas, instalar aplicaciones ni subir archivos a servidores intermedios en la nube.
            </p>
          </div>

          {/* How it works */}
          <div className="space-y-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/5">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Wifi className="w-4 h-4 text-emerald-500" />
              <span>¿Cómo funciona?</span>
            </h4>
            <p className="text-xs sm:text-sm leading-relaxed">
              Cuando abres Drop Zone en dos o más dispositivos conectados a la misma red local o unidos mediante una sala segura (con código numérico o QR), los navegadores se descubren automáticamente a través de un servidor de señalización ligero. Una vez encontrados, establecen un canal directo de comunicación <strong>WebRTC (Peer-to-Peer)</strong>.
            </p>
          </div>

          {/* Security & Architecture */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/5 space-y-2">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 w-fit">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h5 className="text-xs font-bold text-slate-900 dark:text-white">Seguridad y Cifrado E2E</h5>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Los datos viajan directamente de un dispositivo a otro mediante WebRTC DataChannels cifrados con estándares web criptográficos avanzados. Ningún tercero ni servidor puede inspeccionar el contenido.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/5 space-y-2">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500 w-fit">
                <Server className="w-5 h-5" />
              </div>
              <h5 className="text-xs font-bold text-slate-900 dark:text-white">Cero Almacenamiento</h5>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Los archivos nunca se almacenan en ningún servidor. El servidor central únicamente facilita la conexión inicial de señalización, manteniendo la máxima privacidad.
              </p>
            </div>
          </div>

          {/* FAQ Section */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-indigo-500" />
              <span>Preguntas Frecuentes (FAQ)</span>
            </h4>
            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-white/5">
                <p className="font-bold text-slate-900 dark:text-white mb-1">¿Necesito instalar alguna aplicación o extensión?</p>
                <p className="text-slate-500 dark:text-slate-400">No. Funciona directamente en cualquier navegador moderno tanto en ordenadores, tablets como móviles.</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-white/5">
                <p className="font-bold text-slate-900 dark:text-white mb-1">¿Hay límite en el tamaño de los archivos?</p>
                <p className="text-slate-500 dark:text-slate-400">Al ser transferencia P2P directa, puedes transferir archivos o carpetas enteras de cualquier tamaño, limitado únicamente por la memoria y el almacenamiento de tu dispositivo.</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-white/5">
                <p className="font-bold text-slate-900 dark:text-white mb-1">¿Funciona sin conexión a internet?</p>
                <p className="text-slate-500 dark:text-slate-400">Si ambos dispositivos están en la misma red Wi-Fi local y ya han cargado la aplicación, la transferencia es totalmente local y directa.</p>
              </div>
            </div>
          </div>

          {/* Tech Stack */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Code className="w-4 h-4 text-blue-500" />
              <span>Stack Tecnológico</span>
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-medium">
              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 flex items-center gap-2 border border-slate-200 dark:border-white/5">
                <Layers className="w-4 h-4 text-blue-500" />
                <span>React 19 + Vite</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 flex items-center gap-2 border border-slate-200 dark:border-white/5">
                <Layers className="w-4 h-4 text-indigo-500" />
                <span>TypeScript</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 flex items-center gap-2 border border-slate-200 dark:border-white/5">
                <Layers className="w-4 h-4 text-purple-500" />
                <span>Tailwind CSS</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 flex items-center gap-2 border border-slate-200 dark:border-white/5">
                <Layers className="w-4 h-4 text-emerald-500" />
                <span>WebRTC DataChannels</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-white/10 text-center text-xs text-slate-500">
            Autor: Aitor Sánchez Gutiérrez. © 2026 - Todos los derechos reservados.
          </div>
        </div>
    </ModalShell>
  );
};
