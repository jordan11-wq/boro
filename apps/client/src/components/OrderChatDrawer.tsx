'use client';

import type { OrderMessageRecord } from '@boro/core/data';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Send, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { useClientData } from '@/providers/ClientProviders';

export interface OrderChatDrawerProps {
  open: boolean;
  onClose: () => void;
  orderId: string;
  orderRef: string;
  driverName: string;
  driverPlate?: string | null;
  clientName: string;
}

const QUICK_REPLIES = [
  'Je suis devant le portail',
  'Appelez-moi à l’arrivée',
  'Le destinataire est prévenu',
  'Merci, bonne route !',
] as const;

export function OrderChatDrawer({
  open,
  onClose,
  orderId,
  orderRef,
  driverName,
  driverPlate,
  clientName,
}: OrderChatDrawerProps) {
  const data = useClientData();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const { data: messages = [] } = useQuery<OrderMessageRecord[]>({
    queryKey: ['order-messages', orderId],
    queryFn: () => data.orders.listMessages(orderId),
    enabled: open,
    refetchInterval: open ? 1500 : false,
  });

  const sendMutation = useMutation({
    mutationFn: (text: string) =>
      data.orders.sendMessage(orderId, {
        senderRole: 'client',
        senderName: clientName,
        text,
      }),
    onSuccess: () => {
      setDraft('');
      void queryClient.invalidateQueries({ queryKey: ['order-messages', orderId] });
    },
  });

  useEffect(() => {
    if (!open) return;
    if (typeof endRef.current?.scrollIntoView === 'function') {
      endRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [open, messages.length]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!draft.trim() || sendMutation.isPending) return;
    sendMutation.mutate(draft.trim());
  };

  const initials = driverName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-[#121726]/45 backdrop-blur-[2px]"
      />
      <aside
        role="dialog"
        aria-label={`Chat avec ${driverName}`}
        className="boro-toast-enter relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-elevated"
      >
        {/* En-tête du chat */}
        <div className="flex items-center justify-between gap-3 border-b border-[#EAE6E0] bg-[#121726] px-5 py-4 text-white">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-extrabold text-white">
              {initials || 'BR'}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold">{driverName}</p>
              <p className="flex items-center gap-1.5 truncate text-[11px] text-white/75">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span>
                  En ligne · #{orderRef}
                  {driverPlate ? ` · ${driverPlate}` : ''}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fermer le chat"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Bandeau confidentialité */}
        <div className="flex items-center gap-2 border-b border-[#F0ECE6] bg-[#FAF8F5] px-4 py-2 text-[11px] font-medium text-ink-500">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-status-success-fg" />
          <span>Messagerie chiffrée FastLivrô · Ne partagez le code 4 chiffres qu&apos;à la remise.</span>
        </div>

        {/* Fil des messages */}
        <div className="flex-1 space-y-3 overflow-y-auto bg-[#F7F6F3] px-4 py-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
                <MessageSquare className="h-6 w-6" />
              </span>
              <p className="mt-3 text-sm font-bold text-ink-950">
                Démarrez la conversation avec {driverName}
              </p>
              <p className="mt-1 max-w-xs text-xs text-ink-500">
                Précisez un repère (couleur du portail, étage) ou envoyez un message rapide
                ci-dessous.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const time = new Date(msg.createdAt).toLocaleTimeString('fr-CI', {
                hour: '2-digit',
                minute: '2-digit',
              });

              if (msg.senderRole === 'system') {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <span className="rounded-pill bg-white px-3 py-1 text-[11px] font-semibold text-ink-500 shadow-sm">
                      {msg.text}
                    </span>
                  </div>
                );
              }

              const isClient = msg.senderRole === 'client';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isClient ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={
                      isClient
                        ? 'max-w-[82%] rounded-2xl rounded-br-sm bg-brand-500 px-3.5 py-2.5 text-sm font-medium text-white shadow-sm'
                        : 'max-w-[82%] rounded-2xl rounded-bl-sm border border-[#EAE6E0] bg-white px-3.5 py-2.5 text-sm font-medium text-ink-950 shadow-sm'
                    }
                  >
                    <p className="leading-relaxed">{msg.text}</p>
                  </div>
                  <span className="mt-1 px-1 font-mono text-[10px] text-ink-400">
                    {isClient ? 'Vous' : msg.senderName.split(/\s+/)[0]} · {time}
                  </span>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {/* Réponses rapides Abidjan */}
        <div className="border-t border-[#EAE6E0] bg-white px-4 pt-3 pb-2">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {QUICK_REPLIES.map((reply) => (
              <button
                key={reply}
                type="button"
                disabled={sendMutation.isPending}
                onClick={() => sendMutation.mutate(reply)}
                className="shrink-0 rounded-pill border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700"
              >
                {reply}
              </button>
            ))}
          </div>
        </div>

        {/* Zone de saisie */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-[#F0ECE6] bg-white px-4 py-3"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Écrire à ${driverName.split(/\s+/)[0]}…`}
            className="min-h-[46px] flex-1 rounded-pill border border-[#DCD7CF] bg-[#FAF8F5] px-4 text-sm text-ink-950 placeholder:text-ink-400 focus:border-brand-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Envoyer le message"
            disabled={!draft.trim() || sendMutation.isPending}
            className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-brand-500 text-white shadow-cta transition-transform hover:bg-brand-600 active:scale-95 disabled:opacity-45"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
