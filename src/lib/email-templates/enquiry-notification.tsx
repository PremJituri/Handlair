import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";

export type EnquiryEmailData = {
  name: string;
  company: string;
  email: string;
  mobile: string;
  city: string;
  country: string;
  message: string;
  submittedAt: string;
};

const rows = (data: EnquiryEmailData): [string, string][] => [
  ["Name", data.name],
  ["Company", data.company],
  ["Email", data.email],
  ["Mobile", data.mobile],
  ["City", data.city],
  ["Country", data.country],
  ["Submitted", data.submittedAt],
];

/** Visitor text is only ever passed as React text children, so it is escaped
 * and can never become markup or a link written by this template. */
export function EnquiryNotificationEmail(data: EnquiryEmailData) {
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>New enquiry received on the Handlair website</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={eyebrow}>Handlair website</Text>
          <Heading style={heading}>New enquiry</Heading>
          <Section>
            {rows(data).map(([label, value]) => (
              <Text key={label} style={row}>
                <span style={labelStyle}>{label}: </span>
                {value || "—"}
              </Text>
            ))}
          </Section>
          <Hr style={rule} />
          <Text style={labelStyle}>Requirement</Text>
          <Text style={message}>{data.message}</Text>
          <Hr style={rule} />
          <Text style={note}>Reply to this email to answer the visitor directly.</Text>
        </Container>
      </Body>
    </Html>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function enquiryNotificationText(data: EnquiryEmailData) {
  return [
    "New enquiry from the Handlair website",
    "",
    ...rows(data).map(([label, value]) => `${label}: ${value || "-"}`),
    "",
    "Requirement:",
    data.message,
    "",
    "Reply to this email to answer the visitor directly.",
  ].join("\n");
}

const font = "'IBM Plex Serif', Georgia, serif";
const main = { backgroundColor: "#ffffff", fontFamily: font, color: "#050315" };
const container = { padding: "24px 28px", maxWidth: "600px" };
const eyebrow = { margin: "0", fontSize: "14px", fontWeight: 700, color: "#2dcd74" };
const heading = { margin: "4px 0 20px", fontSize: "24px", lineHeight: "1.3", color: "#050315" };
const row = { margin: "0 0 8px", fontSize: "15px", lineHeight: "1.5" };
const labelStyle = { margin: "0 0 6px", fontSize: "15px", fontWeight: 700 };
const message = {
  margin: "0",
  fontSize: "15px",
  lineHeight: "1.6",
  whiteSpace: "pre-wrap" as const,
};
const rule = { borderColor: "#e4ffdc", margin: "20px 0" };
const note = { margin: "0", fontSize: "13px", color: "#555555" };
