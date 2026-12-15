import { useTranslation } from "react-i18next";
import { Button } from "@/shared/components/ui/button";
import CancelSVG from "@/diplomat/presentation/images/cancel.svg?react";
import InfoModal from "@/diplomat/presentation/components/Common/InfoModal";

type Props = {
  error: unknown;
  resetErrorBoundary: (...args: unknown[]) => void;
};

function isChunkLoadError(error: unknown) {
  const message = (error as { message?: string } | null)?.message ?? "";

  return (
    message.includes("Failed to fetch dynamically imported module") ||
    message.includes("Importing a module script failed") ||
    message.includes("error loading dynamically imported module")
  );
}

export default function Error({ error, resetErrorBoundary }: Props) {
  const { t } = useTranslation();
  const chunkError = isChunkLoadError(error);

  function errorMessage() {
    if (chunkError) {
      return t("pages.error.body");
    }

    const apiError = error as {
      response?: { data?: { error?: { message?: string }; message?: string } };
      message?: string;
    };

    return (
      apiError?.response?.data?.error?.message ||
      apiError?.response?.data?.message ||
      apiError?.message ||
      t("pages.error.body")
    );
  }

  return (
    <InfoModal.Modal
      Icon={CancelSVG}
      showModal
      title={t("pages.error.title")}
    >
      <InfoModal.Text className="font-semibold text-foreground">
        {errorMessage()}
      </InfoModal.Text>

      {chunkError ? (
        <Button onClick={() => window.location.reload()}>
          {t("pages.error.reload")}
        </Button>
      ) : (
        <Button onClick={resetErrorBoundary}>{t("common.close")}</Button>
      )}
    </InfoModal.Modal>
  );
}
