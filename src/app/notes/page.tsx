"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth-context";

 type TagRow = {
   id: string;
   owner_id: string;
   name: string;
   created_at: string;
 };

 type NoteTagRow = {
   tag_id: string;
   tags: { id: string; name: string } | { id: string; name: string }[] | null;
 };

type NoteRow = {
  id: string;
  owner_id: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
  note_tags?: NoteTagRow[];
};

export default function NotesPage() {
  const router = useRouter();
  const { user, loading, signOut } = useAuth();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [creating, setCreating] = useState(false);

  const [tagName, setTagName] = useState("");
  const [tags, setTags] = useState<TagRow[]>([]);
  const [tagSubmitting, setTagSubmitting] = useState(false);

  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [live, setLive] = useState(true);

  const channelRef = useRef<RealtimeChannel | null>(null);

  const selected = useMemo(
    () => notes.find((n) => n.id === selectedId) ?? null,
    [notes, selectedId],
  );

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  async function loadTags() {
    const { data, error } = await supabase
      .from("tags")
      .select("id, owner_id, name, created_at")
      .order("name", { ascending: true });

    if (error) throw error;
    setTags((data ?? []) as TagRow[]);
  }

  async function loadNotes() {
    const { data, error } = await supabase
      .from("notes")
      .select("id, owner_id, title, body, created_at, updated_at, note_tags(tag_id, tags(id, name))")
      .order("updated_at", { ascending: false });

    if (error) throw error;
    const nextNotes = (data ?? []) as NoteRow[];
    setNotes(nextNotes);
    if (selectedId && !nextNotes.some((n) => n.id === selectedId)) setSelectedId(null);
  }

  async function loadAll() {
    await Promise.all([loadNotes(), loadTags()]);
  }

  useEffect(() => {
    if (!user) return;

    void loadAll();

    if (!live) {
      channelRef.current?.unsubscribe();
      channelRef.current = null;
      return;
    }

    channelRef.current?.unsubscribe();

    const channel = supabase
      .channel("notes-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notes" },
        () => {
          void loadAll();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tags" },
        () => {
          void loadAll();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "note_tags" },
        () => {
          void loadAll();
        },
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      channel.unsubscribe();
      channelRef.current = null;
    };
  }, [user, live]);

  async function createNote(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;

    setCreating(true);
    try {
      const { error } = await supabase.from("notes").insert({
        owner_id: user.id,
        title: title.trim() || "Untitled",
        body: body.trim() || "",
      });
      if (error) throw error;

      setTitle("");
      setBody("");
      await loadNotes();
    } finally {
      setCreating(false);
    }
  }

  async function createTag(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;

    const name = tagName.trim();
    if (!name) return;

    setTagSubmitting(true);
    try {
      const { error } = await supabase.from("tags").insert({ owner_id: user.id, name });
      if (error) throw error;

      setTagName("");
      await loadTags();
    } finally {
      setTagSubmitting(false);
    }
  }

  async function toggleTagForSelected(tagId: string, nextChecked: boolean) {
    if (!selected) return;

    if (nextChecked) {
      const { error } = await supabase.from("note_tags").insert({ note_id: selected.id, tag_id: tagId });
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("note_tags")
        .delete()
        .eq("note_id", selected.id)
        .eq("tag_id", tagId);
      if (error) throw error;
    }

    await loadNotes();
  }

  async function updateSelected(patch: Partial<Pick<NoteRow, "title" | "body">>) {
    if (!selected) return;

    const { error } = await supabase
      .from("notes")
      .update({ ...patch })
      .eq("id", selected.id);

    if (error) throw error;
    await loadNotes();
  }

  async function deleteSelected() {
    if (!selected) return;

    const { error } = await supabase.from("notes").delete().eq("id", selected.id);
    if (error) throw error;

    setSelectedId(null);
    await loadNotes();
  }

  if (loading) {
    return <div className="min-h-screen bg-zinc-50" />;
  }

  if (!user) {
    return <div className="min-h-screen bg-zinc-50" />;
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-lg font-semibold">My Notes</h1>
            <p className="text-xs text-zinc-500">Signed in as {user.email}</p>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={live}
                onChange={(e) => setLive(e.target.checked)}
              />
              Live updates
            </label>
            {!live ? (
              <button className="rounded-md border px-3 py-2 text-sm" onClick={() => void loadAll()}>
                Refresh
              </button>
            ) : null}
            <button
              className="rounded-md bg-zinc-900 px-3 py-2 text-sm text-white"
              onClick={() => void signOut()}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl grid-cols-1 gap-6 px-6 py-6 md:grid-cols-2">
        <section className="rounded-xl border bg-white p-4">
          <h2 className="text-sm font-semibold">Create note</h2>
          <form onSubmit={createNote} className="mt-3 space-y-3">
            <input
              className="w-full rounded-md border px-3 py-2 text-sm"
              placeholder="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              className="h-28 w-full rounded-md border px-3 py-2 text-sm"
              placeholder="Body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <button
              type="submit"
              disabled={creating}
              className="rounded-md bg-zinc-900 px-3 py-2 text-sm text-white disabled:opacity-60"
            >
              {creating ? "Creating..." : "Add"}
            </button>
          </form>
        </section>

        <section className="rounded-xl border bg-white p-4">
          <h2 className="text-sm font-semibold">Your notes</h2>
          <div className="mt-3 grid gap-2">
            {notes.length === 0 ? (
              <p className="text-sm text-zinc-600">No notes yet.</p>
            ) : (
              notes.map((n) => (
                <button
                  key={n.id}
                  className={`rounded-md border px-3 py-2 text-left text-sm transition-colors ${
                    selectedId === n.id ? "bg-zinc-100" : "hover:bg-zinc-50"
                  }`}
                  onClick={() => setSelectedId(n.id)}
                >
                  <div className="font-medium">{n.title || "Untitled"}</div>
                  <div className="line-clamp-1 text-xs text-zinc-600">{n.body}</div>
                </button>
              ))
            )}
          </div>

          {selected ? (
            <div className="mt-6 border-t pt-4">
              <h3 className="text-sm font-semibold">Edit selected</h3>
              <div className="mt-3 space-y-3">
                <input
                  className="w-full rounded-md border px-3 py-2 text-sm"
                  value={selected.title}
                  onChange={(e) => {
                    const next = e.target.value;
                    setNotes((prev) =>
                      prev.map((p) => (p.id === selected.id ? { ...p, title: next } : p)),
                    );
                  }}
                  onBlur={() => void updateSelected({ title: selected.title })}
                />
                <textarea
                  className="h-28 w-full rounded-md border px-3 py-2 text-sm"
                  value={selected.body}
                  onChange={(e) => {
                    const next = e.target.value;
                    setNotes((prev) =>
                      prev.map((p) => (p.id === selected.id ? { ...p, body: next } : p)),
                    );
                  }}
                  onBlur={() => void updateSelected({ body: selected.body })}
                />

                <div className="rounded-md border p-3">
                  <div className="text-sm font-semibold">Tags</div>

                  <form className="mt-2 flex gap-2" onSubmit={createTag}>
                    <input
                      className="w-full rounded-md border px-3 py-2 text-sm"
                      placeholder="New tag"
                      value={tagName}
                      onChange={(e) => setTagName(e.target.value)}
                    />
                    <button
                      type="submit"
                      disabled={tagSubmitting}
                      className="rounded-md bg-zinc-900 px-3 py-2 text-sm text-white disabled:opacity-60"
                    >
                      Add
                    </button>
                  </form>

                  <div className="mt-3 grid gap-2">
                    {tags.length === 0 ? (
                      <div className="text-sm text-zinc-600">No tags yet.</div>
                    ) : (
                      tags.map((t) => {
                        const checked =
                          (selected.note_tags ?? []).some((nt) => nt.tag_id === t.id) ?? false;
                        return (
                          <label key={t.id} className="flex items-center gap-2 text-sm text-zinc-700">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => void toggleTagForSelected(t.id, e.target.checked)}
                            />
                            {t.name}
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
                <button
                  className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                  onClick={() => void deleteSelected()}
                >
                  Delete
                </button>
              </div>
            </div>
          ) : null}
        </section>
      </main>

      <footer className="mx-auto max-w-5xl px-6 pb-10 text-xs text-zinc-500">
        Demo: Postgres table with RLS + realtime (postgres_changes).
      </footer>
    </div>
  );
}
