import { Seo } from "@/components/common/Seo";
import { ErrorState, Loading } from "@/components/common/States";
import { PageHeader, Section, ServiceCard, useServices } from "./_parts";

export default function Services() {
  const { data, isLoading, error, refetch } = useServices();
  return (
    <>
      <Seo title="Services — Pet Life Care, Lahore" description="Veterinary services offered at Pet Life Care on Raiwind Road, Lahore." />
      <PageHeader title="Our services" sub="Tell us what your pet needs when you book and the clinic will confirm the details with you." />
      <Section>
        {isLoading ? <Loading /> : error ? <ErrorState message="We couldn't load the services." onRetry={() => refetch()} /> :
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data!.map((s) => <ServiceCard key={s.id} s={s} />)}</div>}
      </Section>
    </>
  );
}
