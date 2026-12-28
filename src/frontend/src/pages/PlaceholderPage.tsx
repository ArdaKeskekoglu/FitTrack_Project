import { QUICK_ACTION_ITEMS, type RouteDefinition } from '@/app/routes';
import { useNavigation } from '@/app/useNavigation';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button, EmptyState, StatusBadge } from '@/components/ui';

export interface PlaceholderPageProps {
  route: RouteDefinition;
}

export function PlaceholderPage({ route }: PlaceholderPageProps) {
  const { navigate } = useNavigation();
  const isDashboard = route.path === '/';

  return (
    <PageContainer
      title={route.title}
      description={route.description}
      actions={
        isDashboard ? (
          <>
            {QUICK_ACTION_ITEMS.map((action, index) => (
              <Button
                key={action.path}
                variant={index === 0 ? 'primary' : 'secondary'}
                onClick={() => navigate(action.path)}
              >
                {action.label}
              </Button>
            ))}
          </>
        ) : (
          <StatusBadge variant="neutral" label={`${route.targetPhase} kapsamında`} />
        )
      }
    >
      {isDashboard ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Haftalık Takvim
              </h2>
              <StatusBadge variant="planned" />
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Planlanan programlar ve takvim kayıtları ilgili fazda API
              entegrasyonu ile bu bölümde görüntülenecektir.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Kayıtlı Programlar ve Son Aktiviteler
              </h2>
              <StatusBadge variant="neutral" label="Faz 1 İskelet" />
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Kişisel antrenman programları, son gerçekleşen aktiviteler ve
              kategori dağılımı sonraki fazlarda eklenecektir.
            </p>
          </div>
        </div>
      ) : (
        <EmptyState
          title={`${route.title} ekranı hazırlanıyor`}
          description={`Bu ekranın uygulama iskeleti ve yönlendirmesi hazır. İş mantığı ve API entegrasyonu ${route.targetPhase} aşamasında geliştirilecektir.`}
          action={
            <Button variant="secondary" onClick={() => navigate('/')}>
              Ana Ekrana Dön
            </Button>
          }
        />
      )}
    </PageContainer>
  );
}
