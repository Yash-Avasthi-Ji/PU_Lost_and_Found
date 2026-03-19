import { useAuth } from '@/hooks/useAuth';
import { StudentDashboard } from '@/components/dashboards/StudentDashboard';
import { StaffDashboard } from '@/components/dashboards/StaffDashboard';
import { AdminDashboard } from '@/components/dashboards/AdminDashboard';
import { DashboardLayout } from '@/components/DashboardLayout';

export default function Dashboard() {
  const { role } = useAuth();

  return (
    <DashboardLayout>
      {role === 'admin' ? <AdminDashboard /> : role === 'staff' ? <StaffDashboard /> : <StudentDashboard />}
    </DashboardLayout>
  );
}
