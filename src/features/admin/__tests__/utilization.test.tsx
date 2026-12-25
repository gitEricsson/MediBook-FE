import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/server';
import type { ComponentType } from 'react';
import DeskAnalytics from '../DeskAnalytics';
import DeskCapacity from '../DeskCapacity';

const doctor = (doctorId: number, doctorName: string, utilizationPercent: number) => ({
  doctorId,
  doctorName,
  specialization: 'Cardiology',
  totalAppointments: 100,
  completedAppointments: utilizationPercent,
  utilizationPercent,
});

function show(Screen: ComponentType) {
  server.use(
    http.get('*/api/v1/admin/analytics/doctor-utilization', () =>
      HttpResponse.json({ success: true, data: { doctors: [doctor(1, 'Dr. Busy', 92), doctor(2, 'Dr. Free', 35)] } }),
    ),
  );
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <Screen />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

// The API sends a percentage, so the screens must not multiply it again.
describe('Doctor utilization is shown as the percentage the API sends', () => {
  it('on Analytics', async () => {
    show(DeskAnalytics);
    expect(await screen.findByText('92%')).toBeInTheDocument();
    expect(screen.getByText('35%')).toBeInTheDocument();
  });

  it('on Capacity, with a matching label', async () => {
    show(DeskCapacity);
    expect(await screen.findByText('92%')).toBeInTheDocument();
    expect(screen.getByText('35%')).toBeInTheDocument();
    expect(screen.getAllByText('Available').length).toBeGreaterThan(0);
  });
});
