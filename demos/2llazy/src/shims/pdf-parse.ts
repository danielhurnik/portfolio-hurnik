export default async function pdfParse(): Promise<never> {
  throw new Error("PDF files are read on the server, which this demo does not have; try a .txt file");
}
