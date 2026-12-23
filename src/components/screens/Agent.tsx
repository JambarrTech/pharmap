"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useApp } from "../AppContext";
import { Awa } from "../ui/icons";
import ChatBubble from "../ui/ChatBubble";
import { SUG } from "@/lib/data";
import { T } from "@/lib/design";
import { trackEvent } from "@/lib/events";

/**
 * Reste monté en permanence (comme dans la maquette, où le champ de saisie
 * garde son texte quand on change d’onglet). `visit` change à chaque fois
 * qu’on (re)clique sur l’onglet Awa, pour re-descendre en bas de la conversation.
 */
export default function Agent({ visit }: { visit: number }) {
  const { messages, send, openF } = useApp();
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const e = scrollRef.current;
    if (e) e.scrollTop = e.scrollHeight;
  }, [messages, visit]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (draft.trim()) trackEvent("awa_question", { query: draft.trim() });
    send(draft);
    setDraft("");
  };

  return (
    <>
      <div id="scroll" ref={scrollRef}>
        <div className="ah">
          <div className="who">
            <span className="avl">
              <Awa size={54} />
            </span>
            <div>
              <h1>Awa</h1>
              <div className="mu s14" style={{ marginTop: 2 }}>
                Assistante santé de PharMap à Tivaouane
              </div>
            </div>
          </div>
          <div className="mu s13" style={{ marginTop: 12 }}>
            DéREM : réponses d’exemple.
          </div>
        </div>
        <div id="msgs" aria-live="polite">
          {messages.map((m) =>
            m.kind === "user" ? (
              <ChatBubble key={m.id} role="user">{m.text}</ChatBubble>
            ) : (
              <div key={m.id} className="ba">
                <span className="av">
                  <Awa size={28} />
                </span>
                <ChatBubble role="bot">
                  {m.kind === "typing" ? (
                    <span className="typ">
                      <i></i>
                      <i></i>
                      <i></i>
                    </span>
                  ) : (
                    <>
                      {m.text}
                      {m.actions?.length ? (
                        <div className="acts">
                          {m.actions.map((a) =>
                            "u" in a ? (
                              <a
                                key={a.l}
                                className="mb"
                                href={a.u}
                                {...(/^http/.test(a.u) ? { target: "_blank", rel: "noopener" } : {})}
                              >
                                {a.l}
                              </a>
                            ) : (
                              <button type="button" key={a.l} className="mb" onClick={() => openF(a.f, "agent")}>
                                {a.l}
                              </button>
                            ),
                          )}
                        </div>
                      ) : null}
                    </>
                  )}
                </ChatBubble>
              </div>
            ),
          )}
        </div>
      </div>

      <div className="sgs" id="sgs">
        {SUG.map((x) => (
          <button type="button" key={x} onClick={() => { trackEvent("awa_question", { query: x }); send(x); }}>
            {x}
          </button>
        ))}
      </div>

      <form id="cmp" className="cmp" onSubmit={onSubmit}>
        <input
          id="aq"
          type="text"
          placeholder="Demande à Awa"
          aria-label="Ta question pour Awa"
          autoComplete="off"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="send" aria-label="Envoyer">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke={T.surface}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
        </button>
      </form>
    </>
  );
}

