const WHATSAPP = "919092733568";

/** Opens a WhatsApp chat with the message already written. */
export const whatsappLink = (text = "Hello Greybox, I'd like to start a project.") =>
  `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

export const CONTACT = {
  email: "hello@greybox.company",
  rokith: {
    name: "Rokith M",
    displayNumber: "+91 99406 94563",
    phoneNumber: "+919940694563",
  },
  murasolimaran: {
    name: "Murasolimaran E",
    displayNumber: "+91 90927 33568",
    phoneNumber: "+919092733568",
  },
  whatsappUrl: whatsappLink(),
} as const;
