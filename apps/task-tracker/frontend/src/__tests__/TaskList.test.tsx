import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TaskList } from '../components/TaskList';

describe('TaskList', () => {
  it('renders task titles accurately', () => {
    render(
      <TaskList
        tasks={[
          {
            id: 't1',
            title: 'Configure Nginx reverse proxy',
            status: 'IN_PROGRESS',
            priority: 'HIGH',
            attachments: [],
          },
        ]}
        onToggleStatus={vi.fn()}
        onDelete={vi.fn()}
        onRefresh={vi.fn()}
      />
    );

    expect(screen.getByText('Configure Nginx reverse proxy')).toBeInTheDocument();
  });

  it('calls onToggleStatus when clicking the status control', () => {
    const onToggleStatus = vi.fn();
    const task = {
      id: 't2',
      title: 'Set up Cloudflare R2 bucket',
      status: 'TODO' as const,
      priority: 'MEDIUM' as const,
      attachments: [],
    };

    render(
      <TaskList
        tasks={[task]}
        onToggleStatus={onToggleStatus}
        onDelete={vi.fn()}
        onRefresh={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'To Do' }));
    expect(onToggleStatus).toHaveBeenCalledWith(task);
  });

  it('renders empty state when tasks array is empty', () => {
    render(
      <TaskList
        tasks={[]}
        onToggleStatus={vi.fn()}
        onDelete={vi.fn()}
        onRefresh={vi.fn()}
      />
    );

    expect(screen.getByText('No tasks in this view')).toBeInTheDocument();
  });
});
