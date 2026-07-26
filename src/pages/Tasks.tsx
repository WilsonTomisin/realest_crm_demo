import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { Avatar, Badge, EmptyState, Field, Modal } from '../components/ui/Primitives';
import { isOverdue, relativeDay, shortDate } from '../lib/format';
import { seesOnlyOwn } from '../lib/permissions';
import { addDaysIso, todayIso, useCrm } from '../store/CrmContext';
import type { Task, TaskType } from '../types';

const TYPES: TaskType[] = ['call', 'email', 'inspection', 'followup', 'paperwork', 'collection'];

const TYPE_ICON: Record<TaskType, 'phone' | 'mail' | 'pin' | 'refresh' | 'tasks' | 'bolt'> = {
  call: 'phone',
  email: 'mail',
  inspection: 'pin',
  followup: 'refresh',
  paperwork: 'tasks',
  collection: 'bolt',
};

type Filter = 'mine' | 'open' | 'today' | 'overdue' | 'done' | 'all';

export function Tasks() {
  const { state, dispatch, nextId, me } = useCrm();
  const [filter, setFilter] = useState<Filter>(seesOnlyOwn(me.role) ? 'mine' : 'open');
  const [adding, setAdding] = useState(false);

  const today = todayIso();
  const staffName = (id: string) => state.staff.find((s) => s.id === id)?.name ?? 'Unassigned';

  const rows = useMemo(() => {
    const list = state.tasks.filter((t) => {
      switch (filter) {
        case 'mine':
          return !t.done && t.assigneeId === me.id;
        case 'open':
          return !t.done;
        case 'today':
          return !t.done && t.dueDate === today;
        case 'overdue':
          return !t.done && isOverdue(t.dueDate) && t.dueDate !== today;
        case 'done':
          return t.done;
        default:
          return true;
      }
    });
    return [...list].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [state.tasks, filter, today, me.id]);

  const counts = {
    mine: state.tasks.filter((t) => !t.done && t.assigneeId === me.id).length,
    open: state.tasks.filter((t) => !t.done).length,
    today: state.tasks.filter((t) => !t.done && t.dueDate === today).length,
    overdue: state.tasks.filter((t) => !t.done && isOverdue(t.dueDate) && t.dueDate !== today).length,
    done: state.tasks.filter((t) => t.done).length,
    all: state.tasks.length,
  };

  return (
    <>
      <div className="toolbar">
        <div className="chip-row">
          {(['mine', 'open', 'today', 'overdue', 'done', 'all'] as Filter[]).map((f) => (
            <button
              key={f}
              className={`chip${filter === f ? ' active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f[0].toUpperCase() + f.slice(1)} {counts[f]}
            </button>
          ))}
        </div>
        <span className="topbar-spacer" />
        <button className="btn btn-primary" onClick={() => setAdding(true)}>
          <Icon name="plus" size={15} />
          New task
        </button>
      </div>

      <section className="card">
        {rows.map((t) => {
          const overdue = !t.done && isOverdue(t.dueDate) && t.dueDate !== today;
          return (
            <div key={t.id} className={`task-row${t.done ? ' done' : ''}`}>
              <button
                className={`task-check${t.done ? ' checked' : ''}`}
                onClick={() => dispatch({ type: 'task/toggle', id: t.id })}
                aria-label={t.done ? `Reopen "${t.title}"` : `Complete "${t.title}"`}
                aria-pressed={t.done}
              >
                <Icon name="check" size={11} />
              </button>
              <div className="stack" style={{ flex: 1 }}>
                <span className="task-title">{t.title}</span>
                <span className="task-meta">
                  <Icon name={TYPE_ICON[t.type]} size={12} />
                  <span>{t.type}</span>
                  <span>·</span>
                  <span>{t.relatedTo}</span>
                  <span>·</span>
                  <span>{shortDate(t.dueDate)}</span>
                </span>
              </div>
              <span className="row">
                <Avatar name={staffName(t.assigneeId)} />
                {overdue ? (
                  <Badge tone="critical">Overdue · {relativeDay(t.dueDate)}</Badge>
                ) : (
                  <span className="task-meta nowrap">{relativeDay(t.dueDate)}</span>
                )}
              </span>
            </div>
          );
        })}
        {rows.length === 0 && (
          <EmptyState title="Nothing here" hint="Switch filters or add a task to get started." />
        )}
      </section>

      {adding && (
        <NewTaskModal
          staff={state.staff}
          defaultAssignee={me.id}
          onClose={() => setAdding(false)}
          onSave={(task) => {
            dispatch({ type: 'task/add', task: { ...task, id: nextId('tk', state.tasks) } });
            setAdding(false);
          }}
        />
      )}
    </>
  );
}

function NewTaskModal({
  staff,
  defaultAssignee,
  onClose,
  onSave,
}: {
  staff: { id: string; name: string }[];
  defaultAssignee: string;
  onClose: () => void;
  onSave: (task: Omit<Task, 'id'>) => void;
}) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TaskType>('call');
  const [dueDate, setDueDate] = useState(addDaysIso(1));
  const [relatedTo, setRelatedTo] = useState('');
  const [assigneeId, setAssigneeId] = useState(defaultAssignee);

  const valid = title.trim().length > 2;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onSave({
      title: title.trim(),
      type,
      dueDate,
      done: false,
      relatedTo: relatedTo.trim() || 'General',
      assigneeId,
    });
  };

  return (
    <Modal
      title="New task"
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={submit} disabled={!valid}>
            Add task
          </button>
        </>
      }
    >
      <form className="modal-body" onSubmit={submit}>
        <div className="form-grid">
          <Field label="What needs doing" span2>
            <input
              className="input"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Call Chidi Eze about the Emerald Court inspection"
            />
          </Field>
          <Field label="Type">
            <select className="select" value={type} onChange={(e) => setType(e.target.value as TaskType)}>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {t[0].toUpperCase() + t.slice(1)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Due date">
            <input
              className="input"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </Field>
          <Field label="Assigned to">
            <select
              className="select"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Related to">
            <input
              className="input"
              value={relatedTo}
              onChange={(e) => setRelatedTo(e.target.value)}
              placeholder="Lead, client or estate"
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
