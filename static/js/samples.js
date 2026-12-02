export const TAB_META = {
  message: {
    label: "Message",
    placeholder: "Paste an SMS, email, payment request, or suspicious text here...",
    rows: 4,
  },
  url: {
    label: "URL",
    placeholder: "Paste a suspicious link, e.g. https://paypa1-secure.com/verify",
    rows: 2,
  },
  ip: {
    label: "IP Address",
    placeholder: "Enter an IPv4 address, e.g. 45.77.12.9 or 192.168.1.1",
    rows: 2,
  },
};

export const SAMPLES = [
  {
    title: "Phishing SMS",
    tab: "message",
    text: "URGENT: Your SBI account will be blocked within 24 hours. Update KYC at http://sbi-kyc-update.xyz/login and share the OTP.",
  },
  {
    title: "Suspicious URL",
    tab: "url",
    text: "https://paypa1-secure.com/verify",
  },
  {
    title: "Check an IP",
    tab: "ip",
    text: "45.77.12.9",
  },
];
