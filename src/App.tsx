import { FormEvent, useEffect, useMemo, useState } from 'react';
import { generateClient } from 'aws-amplify/data';
import { Check, Cloud, Plus, Sparkles, Trash2 } from 'lucide-react';
import type { Schema } from '../amplify/data/resource';

interface NoteItem {
  id: string;
  title: string;
  description?: string | null;
  category?: string | null;
  priority?: string | null;
  isDone?: boolean | null;
}

const CATEGORIES = ['DAM / DDII', 'AWS Cloud', 'Club de Física', 'Personal'] as const;
const PRIORITIES = ['Alta', 'Media', 'Baja'] as const;

const INITIAL_DEMO_NOTES: NoteItem[] = [
  {
    id: 'demo-1',
    title: 'Desplegar NoeCloud en AWS Amplify',
    description: 'Conectar GitHub + DynamoDB + AppSync para la práctica de Desarrollo de Interfaces.',
    category: 'AWS Cloud',
    priority: 'Alta',
    isDone: false,
  },
  {
    id: 'demo-2',
    title: 'Revisar trabajos de Laravel Rust y Flutter',
    description: 'Comprobar los PDFs compilados en Overleaf con la plantilla de Nebrija.',
    category: 'DAM / DDII',
    priority: 'Media',
    isDone: true,
  },
];

interface AppProps {
  isCloudConnected: boolean;
}

export default function App({ isCloudConnected }: AppProps) {
  const client = useMemo(
    () => (isCloudConnected ? generateClient<Schema>() : null),
    [isCloudConnected]
  );

  const [notes, setNotes] = useState<NoteItem[]>(isCloudConnected ? [] : INITIAL_DEMO_NOTES);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('DAM / DDII');
  const [priority, setPriority] = useState<string>('Media');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!client) return;
    const sub = client.models.StudyNote.observeQuery().subscribe({
      next: ({ items }) => {
        setNotes([...items]);
      },
      error: (err) => {
        console.error('Error sincronizando con AWS DynamoDB:', err);
      },
    });
    return () => sub.unsubscribe();
  }, [client]);

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    setSaving(true);
    try {
      if (client) {
        await client.models.StudyNote.create({
          title: cleanTitle,
          description: description.trim() || undefined,
          category,
          priority,
          isDone: false,
        });
      } else {
        setNotes((prev) => [
          {
            id: crypto.randomUUID(),
            title: cleanTitle,
            description: description.trim(),
            category,
            priority,
            isDone: false,
          },
          ...prev,
        ]);
      }
      setTitle('');
      setDescription('');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleDone(note: NoteItem) {
    const nextDone = !note.isDone;
    if (client) {
      await client.models.StudyNote.update({
        id: note.id,
        isDone: nextDone,
      });
    } else {
      setNotes((prev) =>
        prev.map((item) => (item.id === note.id ? { ...item, isDone: nextDone } : item))
      );
    }
  }

  async function handleDelete(id: string) {
    if (client) {
      await client.models.StudyNote.delete({ id });
    } else {
      setNotes((prev) => prev.filter((item) => item.id !== id));
    }
  }

  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      const catOk = selectedCategory === 'Todas' || n.category === selectedCategory;
      const statusOk =
        statusFilter === 'all' ||
        (statusFilter === 'done' && Boolean(n.isDone)) ||
        (statusFilter === 'pending' && !n.isDone);
      return catOk && statusOk;
    });
  }, [notes, selectedCategory, statusFilter]);

  const completedCount = notes.filter((n) => n.isDone).length;
  const progressPercent = notes.length ? Math.round((completedCount / notes.length) * 100) : 0;

  return (
    <main className="app-shell">
      <section className="hero-card">
        <div className="hero-top">
          <div className="brand-group">
            <div className="brand-icon">
              <Cloud size={26} />
            </div>
            <div>
              <h1 className="brand-title">NoeCloud Notes</h1>
              <p className="brand-sub">
                Planner DAM · React + Vite + AWS Amplify Gen 2 (DynamoDB)
              </p>
            </div>
          </div>

          <span className={`cloud-pill ${isCloudConnected ? 'connected' : 'local'}`}>
            <span className="status-dot" />
            {isCloudConnected ? 'Conectado a AWS DynamoDB' : 'Vista previa local'}
          </span>
        </div>

        <div className="progress-wrap">
          <div className="progress-header">
            <span>Progreso de tus notas en la nube</span>
            <span>
              {completedCount} / {notes.length} completadas ({progressPercent}%)
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      </section>

      <section className="glass-card">
        <h2 className="section-label">
          <Sparkles size={18} color="#7c3aed" />
          Nueva nota o tarea en la nube
        </h2>
        <form className="note-form" onSubmit={handleAddNote}>
          <input
            className="input-field"
            type="text"
            placeholder="Ej. Entregar práctica de AWS Amplify en Blackboard..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <textarea
            className="textarea-field"
            placeholder="Detalles, enlaces o apuntes rápidos (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="form-row">
            <select
              className="select-field"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  Categoría: {cat}
                </option>
              ))}
            </select>
            <select
              className="select-field"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {PRIORITIES.map((prio) => (
                <option key={prio} value={prio}>
                  Prioridad: {prio}
                </option>
              ))}
            </select>
          </div>
          <button className="btn-primary" type="submit" disabled={saving}>
            <Plus size={18} />
            {saving ? 'Guardando en DynamoDB...' : 'Guardar en la nube'}
          </button>
        </form>
      </section>

      <section className="glass-card">
        <div className="filters-bar">
          <div className="pill-group">
            {['Todas', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-pill ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="pill-group">
            <button
              type="button"
              className={`filter-pill ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              Todas
            </button>
            <button
              type="button"
              className={`filter-pill ${statusFilter === 'pending' ? 'active' : ''}`}
              onClick={() => setStatusFilter('pending')}
            >
              Pendientes
            </button>
            <button
              type="button"
              className={`filter-pill ${statusFilter === 'done' ? 'active' : ''}`}
              onClick={() => setStatusFilter('done')}
            >
              Hechas
            </button>
          </div>
        </div>

        {filteredNotes.length === 0 ? (
          <div className="empty-state">
            Todavía no hay notas en esta vista. Añade la primera arriba y se guardará en Amazon DynamoDB.
          </div>
        ) : (
          <div className="notes-list">
            {filteredNotes.map((note) => {
              const prioClass =
                note.priority === 'Alta'
                  ? 'badge-alta'
                  : note.priority === 'Baja'
                    ? 'badge-baja'
                    : 'badge-media';
              return (
                <article key={note.id} className={`note-item ${note.isDone ? 'done' : ''}`}>
                  <div className="note-left">
                    <button
                      type="button"
                      className={`check-btn ${note.isDone ? 'checked' : ''}`}
                      onClick={() => handleToggleDone(note)}
                      aria-label="Marcar como completada"
                    >
                      {note.isDone && <Check size={14} strokeWidth={3} />}
                    </button>
                    <div>
                      <h3 className="note-title">{note.title}</h3>
                      {note.description && <p className="note-desc">{note.description}</p>}
                      <div className="note-badges">
                        {note.category && <span className="badge badge-cat">{note.category}</span>}
                        {note.priority && (
                          <span className={`badge ${prioClass}`}>Prioridad {note.priority}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="delete-btn"
                    onClick={() => handleDelete(note.id)}
                    aria-label="Eliminar nota"
                  >
                    <Trash2 size={17} />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <footer className="footer-credit">
        Noelia Cantador Bosqued · 2º DAM (Desarrollo de Interfaces) · Desplegado en AWS Amplify Gen 2
      </footer>
    </main>
  );
}
