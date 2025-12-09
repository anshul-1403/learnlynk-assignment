// frontend/pages/dashboard/today.tsx
import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";

type Task = {
  id: string;
  application_id: string;
  title: string;
  type: string;
  status: string;
  due_at: string;
};

export default function Today() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTasks();
  }, []);

  async function fetchTasks() {
    setLoading(true);
    try {
      const today = new Date();
      const start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
      const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);

      const { data, error } = await supabase
        .from("tasks")
        .select("id,application_id,title,type,status,due_at")
        .gte("due_at", start.toISOString())
        .lte("due_at", end.toISOString())
        .neq("status", "completed")
        .order("due_at", { ascending: true });

      if (error) throw error;
      setTasks((data as Task[]) || []);
    } catch (err) {
      console.error("Error fetching tasks:", err);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }

  async function markComplete(taskId: string) {
    try {
      const { error } = await supabase
        .from("tasks")
        .update({ status: "completed" })
        .eq("id", taskId);
      if (error) throw error;
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (err) {
      console.error("Failed to mark complete:", err);
      alert("Failed to mark complete. Check console.");
    }
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>Tasks Due Today</h1>
      {loading && <p>Loading…</p>}
      {!loading && tasks.length === 0 && <p>No tasks for today.</p>}
      <div>
        {tasks.map((t) => (
          <div key={t.id} style={{ border: "1px solid #ddd", padding: 12, marginBottom: 12 }}>
            <div style={{ fontWeight: 600 }}>{t.title}</div>
            <div>Type: {t.type}</div>
            <div>Application: {t.application_id}</div>
            <div>Due: {new Date(t.due_at).toLocaleString()}</div>
            <div>Status: {t.status}</div>
            <button style={{ marginTop: 8 }} onClick={() => markComplete(t.id)}>Mark Complete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
