import { useAuth } from '@/hooks/useAuth';
import { Helmet } from 'react-helmet-async';
import { StudentDashboard } from '@/components/dashboards/StudentDashboard';
import { StaffDashboard } from '@/components/dashboards/StaffDashboard';
import { AdminDashboard } from '@/components/dashboards/AdminDashboard';
import { DashboardLayout } from '@/components/DashboardLayout';

export default function Dashboard() {
  const { role } = useAuth();

  return (
    <DashboardLayout>
      <Helmet>
        <title>Dashboard | PU Lost & Found</title>
      </Helmet>
      {role === 'admin' ? <AdminDashboard /> : role === 'staff' ? <StaffDashboard /> : <StudentDashboard />}
    </DashboardLayout>
  );
}
