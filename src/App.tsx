import { Navigate, Route, Routes } from 'react-router-dom'
import { RequireAdmin, RequireAuth } from '@/auth/guards'
import { AdminLayout } from '@/layouts/AdminLayout'
import { StackLayout, TabLayout } from '@/layouts/UserLayouts'
import { LoginPage, SignupPage } from '@/pages/AuthPages'
import { ChallengePage } from '@/pages/ChallengePage'
import { GroupBuyDetailPage } from '@/pages/GroupBuyDetailPage'
import { HomePage } from '@/pages/HomePage'
import { MePage } from '@/pages/MePage'
import { MyParticipationsPage, ParticipationDetailPage } from '@/pages/MyParticipationsPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { PayPage } from '@/pages/PayPage'
import { PaymentResultPage } from '@/pages/PaymentResultPage'
import { WaitPage } from '@/pages/WaitPage'
import { AdminCreatePage } from '@/pages/admin/AdminCreatePage'
import { AdminListPage } from '@/pages/admin/AdminListPage'
import { AdminPaymentsPage } from '@/pages/admin/AdminPaymentsPage'
import { AdminStatusPage } from '@/pages/admin/AdminStatusPage'

export function App() {
  return (
    <Routes>
      {/* 하단 탭이 있는 화면 */}
      <Route element={<TabLayout />}>
        <Route index element={<HomePage />} />
        <Route element={<RequireAuth />}>
          <Route path="my" element={<MyParticipationsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="me" element={<MePage />} />
        </Route>
      </Route>

      {/* 탭 없는 흐름 화면 */}
      <Route element={<StackLayout />}>
        <Route path="login" element={<LoginPage />} />
        <Route path="signup" element={<SignupPage />} />
        <Route path="group-buys/:id" element={<GroupBuyDetailPage />} />
        <Route element={<RequireAuth />}>
          <Route path="group-buys/:id/challenge" element={<ChallengePage />} />
          <Route path="group-buys/:id/wait" element={<WaitPage />} />
          <Route path="participations/:id/pay" element={<PayPage />} />
          <Route path="participations/:id/result" element={<PaymentResultPage />} />
          {/* PG 결제창이 돌아오는 주소 (FRONT_RETURN_URL 기본값) */}
          <Route path="payments/return" element={<PaymentResultPage />} />
          <Route path="my/:id" element={<ParticipationDetailPage />} />
        </Route>
      </Route>

      {/* 관리자 (ADMIN만) */}
      <Route element={<RequireAuth />}>
        <Route element={<RequireAdmin />}>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminListPage />} />
            <Route path="new" element={<AdminCreatePage />} />
            <Route path="group-buys/:id" element={<AdminStatusPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
