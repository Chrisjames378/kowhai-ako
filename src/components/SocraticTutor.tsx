import { MessageSquarePlus, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NZ_CURRICULUM_MODULES } from '../data/nzCurriculum';
import {
  addTutorMessage,
  createTutorSession,
  subscribeSessionMessages,
} from '../lib/firestoreService';
import type {
  AIMessage,
  CurriculumModule,
  FamilyProfile,
  TutorSession,
} from '../types/homeschool';

interface SocraticTutorProps {
  uid: string;
  familyId: string;
  memberUids: string[];
  activeProfile: FamilyProfile;
  sessions: TutorSession[];
  activeSessionId: string | null;
  onSelectSession: (sessionId: string) => void;
  defaultModuleId: string;
}

export function SocraticTutor({
  uid,
  familyId,
  memberUids,
  activeProfile,
  sessions,
  activeSessionId,
  onSelectSession,
  defaultModuleId,
}: SocraticTutorProps) {
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [newModId, setNewModId] = useState(defaultModuleId);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [creatingSession, setCreatingSession] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const profileSessions = sessions.filter((s) => s.studentProfileId === activeProfile.id);
  const activeSession =
    profileSessions.find((s) => s.id === activeSessionId) || profileSessions[0] || null;

  const activeModule: CurriculumModule =
    NZ_CURRICULUM_MODULES.find((m) => m.id === (activeSession?.moduleId || newModId)) ||
    NZ_CURRICULUM_MODULES[0];

  useEffect(() => {
    setNewModId(defaultModuleId);
  }, [defaultModuleId]);

  useEffect(() => {
    if (!activeSession) {
      setMessages([]);
      return;
    }
    const unsub = subscribeSessionMessages(activeSession.id, uid, (msgs) => {
      setMessages(msgs);
    });
    return () => unsub();
  }, [activeSession?.id, uid]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  async function handleNewSession(moduleIdToUse?: string) {
    const mod =
      NZ_CURRICULUM_MODULES.find((m) => m.id === (moduleIdToUse || newModId)) ||
      NZ_CURRICULUM_MODULES[0];
    setCreatingSession(true);
    setError(null);
    try {
      const created = await createTutorSession({
        familyId,
        ownerUid: uid,
        memberUids,
        studentProfileId: activeProfile.id,
        module: mod,
      });
      onSelectSession(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start mentoring session.');
    } finally {
      setCreatingSession(false);
    }
  }

  async function sendPrompt(textToSend: string) {
    const clean = textToSend.trim();
    if (!clean || sending) return;
    setError(null);
    setSending(true);
    setInputText('');

    try {
      let targetSession = activeSession;
      if (!targetSession) {
        const mod =
          NZ_CURRICULUM_MODULES.find((m) => m.id === newModId) || NZ_CURRICULUM_MODULES[0];
        targetSession = await createTutorSession({
          familyId,
          ownerUid: uid,
          memberUids,
          studentProfileId: activeProfile.id,
          module: mod,
        });
        onSelectSession(targetSession.id);
      }

      const historyPayload = [
        ...messages.map((m) => ({ role: m.senderRole, content: m.content })),
        { role: 'user' as const, content: clean },
      ];

      await addTutorMessage({
        sessionId: targetSession.id,
        ownerUid: uid,
        memberUids,
        senderRole: 'user',
        content: clean,
      });

      const modForSession =
        NZ_CURRICULUM_MODULES.find((m) => m.id === targetSession!.moduleId) || activeModule;

      const resp = await fetch('/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleTitle: modForSession.title,
          subject: modForSession.subject,
          nzAlignment: modForSession.nzAlignment,
          moduleDescription: modForSession.description,
          yearLevel: activeProfile.yearLevel,
          studentName: activeProfile.fullName,
          messages: historyPayload,
        }),
      });

      const data = (await resp.json()) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        throw new Error(data.error || 'AI Mentor could not reply right now.');
      }

      await addTutorMessage({
        sessionId: targetSession.id,
        ownerUid: uid,
        memberUids,
        senderRole: 'model',
        content: data.reply,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Session Sidebar */}
        <aside className="lg:col-span-4 bg-white border border-[#E2E8E5] rounded-2xl p-5 space-y-5">
          <div>
            <p className="text-xs font-medium text-[#0E6B4E]">
              Aotearoa Socratic Mentor · {activeProfile.fullName}
            </p>
            <h1 className="font-display text-xl font-semibold text-[#111C18] mt-1">
              Mentoring Sessions
            </h1>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#E2E8E5]">
            <label className="block space-y-1">
              <span className="text-xs text-[#4A5A53]">Start session on module</span>
              <select
                value={newModId}
                onChange={(e) => setNewModId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              >
                {NZ_CURRICULUM_MODULES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.subject} — {m.title}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => handleNewSession()}
              disabled={creatingSession}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>{creatingSession ? 'Creating...' : 'New Mentoring Session'}</span>
            </button>
          </div>

          <div className="space-y-1.5 max-h-[380px] overflow-y-auto">
            {profileSessions.length === 0 ? (
              <p className="text-xs text-[#5B6B64] py-4 text-center">
                No mentoring threads yet. Ask a question below to begin.
              </p>
            ) : (
              profileSessions.map((sess) => {
                const selected = activeSession?.id === sess.id;
                return (
                  <button
                    key={sess.id}
                    type="button"
                    onClick={() => onSelectSession(sess.id)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#EEF2F0] border-[#0E6B4E]/40 text-[#111C18]'
                        : 'bg-white border-transparent hover:bg-[#F7F8F7] text-[#4A5A53]'
                    }`}
                  >
                    <p className="text-[11px] text-[#5B6B64]">{sess.subject}</p>
                    <p className="text-xs font-medium text-[#111C18] truncate mt-0.5">
                      {sess.moduleTitle}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Conversation Stage */}
        <section className="lg:col-span-8 bg-white border border-[#E2E8E5] rounded-2xl flex flex-col min-h-[600px] max-h-[78vh]">
          <div className="px-6 py-4 border-b border-[#E2E8E5] space-y-1">
            <p className="text-xs text-[#5B6B64]">
              {activeModule.subject} · {activeModule.nzAlignment}
            </p>
            <h2 className="font-display text-lg font-semibold text-[#111C18]">
              {activeModule.title}
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {messages.length === 0 ? (
              <div className="py-8 space-y-5">
                <div className="space-y-2 max-w-xl">
                  <p className="text-sm font-medium text-[#111C18]">
                    Kia ora {activeProfile.fullName}! How does Socratic mentoring work?
                  </p>
                  <p className="text-xs text-[#4A5A53] leading-relaxed">
                    Your mentor won&apos;t just hand over the final answer — instead, you&apos;ll
                    break the problem into clear steps together with Aotearoa examples and one
                    guiding question at a time.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#5B6B64]">Suggested starters</p>
                  <div className="flex flex-col sm:flex-row flex-wrap gap-2">
                    {activeModule.starterPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendPrompt(prompt)}
                        className="text-left text-xs text-[#111C18] bg-[#F7F8F7] hover:bg-[#EEF2F0] border border-[#D4DDD8] rounded-xl px-4 py-2.5 transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.senderRole === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? 'bg-[#0E6B4E] text-white'
                          : 'bg-[#F7F8F7] border border-[#E2E8E5] text-[#111C18]'
                      }`}
                    >
                      <p
                        className={`text-[11px] mb-1 ${
                          isUser ? 'text-white/80' : 'text-[#5B6B64]'
                        }`}
                      >
                        {isUser ? activeProfile.fullName : 'Kōwhai Socratic Mentor'}
                      </p>
                      <p>{msg.content}</p>
                    </div>
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="bg-[#F7F8F7] border border-[#E2E8E5] rounded-2xl px-4 py-3 text-xs text-[#5B6B64]">
                  Thinking of the next guiding step...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {error && (
            <div className="mx-6 mb-3 text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3.5 py-2">
              {error}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(inputText);
            }}
            className="p-4 border-t border-[#E2E8E5] flex items-center gap-3"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={`Ask about ${activeModule.subject} or share your working...`}
              maxLength={4000}
              className="flex-1 px-4 py-2.5 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-xl focus:outline-none focus:border-[#0E6B4E]"
            />
            <button
              type="submit"
              disabled={sending || !inputText.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] disabled:opacity-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
