"use client";

import * as React from "react";
import { CalendarDays, Plus, Calendar, Trash2, ShieldCheck, Sparkles } from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";

interface HolidayItem {
  id: string;
  title: string;
  date: string;
  type: "National" | "Company" | "Optional";
  description: string;
}

const INITIAL_HOLIDAYS: HolidayItem[] = [
  { id: "h1", title: "Republic Day", date: "2026-01-26", type: "National", description: "National holiday celebration across India." },
  { id: "h2", title: "Maha Shivratri", date: "2026-02-15", type: "Optional", description: "Festival of Lord Shiva." },
  { id: "h3", title: "Holi", date: "2026-03-04", type: "Company", description: "Festival of Colors celebration." },
  { id: "h4", title: "Ugadi / Gudi Padwa", date: "2026-03-19", type: "Company", description: "Karnataka Traditional New Year." },
  { id: "h5", title: "May Day", date: "2026-05-01", type: "National", description: "International Workers Day observance." },
  { id: "h6", title: "Independence Day", date: "2026-08-15", type: "National", description: "National celebration of Independence." },
  { id: "h7", title: "Gandhi Jayanti", date: "2026-10-02", type: "National", description: "Mahatma Gandhi birthday observance." },
  { id: "h8", title: "Dussehra (Vijayadashami)", date: "2026-10-20", type: "Company", description: "Celebration of victory over evil." },
  { id: "h9", title: "Kannada Rajyotsava", date: "2026-11-01", type: "National", description: "Karnataka Statehood celebration in Bangalore." },
  { id: "h10", title: "Diwali (Deepavali)", date: "2026-11-08", type: "Company", description: "Festival of Lights celebration." },
  { id: "h11", title: "Christmas Day", date: "2026-12-25", type: "Company", description: "Christmas festive holiday." },
];

export default function HolidaysPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN / HR";

  const [holidays, setHolidays] = React.useState<HolidayItem[]>(INITIAL_HOLIDAYS);
  const [showAddModal, setShowAddModal] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [date, setDate] = React.useState(new Date().toISOString().split("T")[0]);
  const [type, setType] = React.useState<"National" | "Company" | "Optional">("Company");
  const [description, setDescription] = React.useState("");

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;

    const newH: HolidayItem = {
      id: `h-${Date.now()}`,
      title,
      date,
      type,
      description,
    };

    setHolidays([...holidays, newH].sort((a, b) => a.date.localeCompare(b.date)));
    setShowAddModal(false);
    setTitle("");
    setDescription("");
  };

  const handleDelete = (id: string) => {
    if (!isAdmin) return;
    setHolidays(holidays.filter((h) => h.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <CalendarDays className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Holiday Calendar 2026</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Official Galactic 3D non-working days, statutory national observances & optional holidays.
            </p>
          </div>
        </div>

        {isAdmin ? (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md shadow-primary/20 transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>Add Holiday</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-muted/40 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-500" />
            <span>View Only Calendar</span>
          </div>
        )}
      </div>

      {/* Holiday Grid Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {holidays.map((h) => {
          const d = new Date(h.date);
          const day = d.getDate();
          const month = d.toLocaleDateString("en-US", { month: "short" });
          const weekday = d.toLocaleDateString("en-US", { weekday: "short" });

          return (
            <div
              key={h.id}
              className="p-5 rounded-2xl border border-border bg-card hover:border-border/80 shadow-sm flex items-start gap-4 transition-all"
            >
              <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex flex-col items-center justify-center shrink-0">
                <span className="text-[10px] font-mono font-bold text-primary uppercase">{month}</span>
                <span className="text-lg font-bold font-mono text-foreground leading-none mt-0.5">{day}</span>
              </div>

              <div className="space-y-1 flex-1">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${
                      h.type === "National"
                        ? "bg-red-500/10 text-red-500 border-red-500/20"
                        : h.type === "Company"
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                        : "bg-purple-500/10 text-purple-500 border-purple-500/20"
                    }`}
                  >
                    {h.type}
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground">{weekday}</span>
                </div>

                <h3 className="text-sm font-bold text-foreground leading-snug">{h.title}</h3>
                <p className="text-[11px] text-muted-foreground line-clamp-2">{h.description}</p>

                {isAdmin && (
                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => handleDelete(h.id)}
                      className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      title="Delete Holiday"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Holiday Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl relative space-y-4 my-8">
            <h3 className="text-base font-bold text-foreground">Add Calendar Holiday</h3>

            <form onSubmit={handleAddHoliday} className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-foreground">Holiday Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Founders Day"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Date *</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Holiday Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    <option value="National">National</option>
                    <option value="Company">Company</option>
                    <option value="Optional">Optional</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief note..."
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-border text-foreground hover:bg-muted font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-primary text-white font-bold hover:bg-primary-hover shadow-md shadow-primary/20"
                >
                  Save Holiday
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
