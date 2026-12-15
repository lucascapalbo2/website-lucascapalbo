import { type HttpPort } from "@/application/ports/HttpPort";

export async function callTestApi(httpClient: HttpPort) {
  return httpClient.post({
    url: "https://teste-capalbo.free.beeceptor.com",
    payload: { testeeee: "teste" },
  });
}
