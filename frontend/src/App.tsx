import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { OidcAuthProvider } from './auth/OidcAuthProvider'
import { RequireAuth, RequireRole } from './auth/RequireAuth'
import { AppLayout } from './components/layout/AppLayout'
import { ToastProvider } from './components/ui/ToastProvider'
import { LoginPage } from './pages/LoginPage'
import { CallbackPage } from './pages/CallbackPage'
import { DashboardPage } from './pages/DashboardPage'
import { CustomersPage } from './pages/customers/CustomersPage'
import { CustomerDetailPage } from './pages/customers/CustomerDetailPage'
import { StaffPage } from './pages/staff/StaffPage'
import { ServiceOrdersPage } from './pages/service-orders/ServiceOrdersPage'
import { NewServiceOrderPage } from './pages/service-orders/NewServiceOrderPage'
import { ServiceOrderDetailPage } from './pages/service-orders/ServiceOrderDetailPage'
import { MyServicesPage } from './pages/MyServicesPage'
import { NotFoundPage } from './pages/NotFoundPage'

export default function App() {
  return (
    <OidcAuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/callback" element={<CallbackPage />} />

            <Route element={<RequireAuth />}>
              <Route element={<AppLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="customers" element={<CustomersPage />} />
                <Route path="customers/:customerId" element={<CustomerDetailPage />} />
                <Route path="service-orders" element={<ServiceOrdersPage />} />
                <Route path="service-orders/:serviceOrderId" element={<ServiceOrderDetailPage />} />

                <Route element={<RequireRole roles={['Admin', 'Receptionist']} />}>
                  <Route path="service-orders/new" element={<NewServiceOrderPage />} />
                </Route>

                <Route element={<RequireRole roles={['Technician']} />}>
                  <Route path="my-services" element={<MyServicesPage />} />
                </Route>

                <Route element={<RequireRole roles={['Admin']} />}>
                  <Route path="staff" element={<StaffPage />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </OidcAuthProvider>
  )
}
