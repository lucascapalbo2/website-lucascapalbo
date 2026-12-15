import { useTranslation } from "react-i18next";
import {
  PageStack,
  PageHeader,
  PageTitle,
  PageSubtitle,
  SurfaceCard,
  SurfaceCardBody,
} from "@/shared/components/layout/page";

export default function TestePage() {
  const { t } = useTranslation();

  return (
    <PageStack>
      <PageHeader>
        <PageTitle>{t("pages.teste.title")}</PageTitle>
        <PageSubtitle>{t("pages.teste.body")}</PageSubtitle>
      </PageHeader>

      <SurfaceCard>
        <SurfaceCardBody>{t("pages.teste.body")}</SurfaceCardBody>
      </SurfaceCard>
    </PageStack>
  );
}
