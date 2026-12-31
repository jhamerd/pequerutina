import { COMPANY } from "../empresa";
import type { Lang } from "./index";

const WHO = [COMPANY.name, `RUC ${COMPANY.ruc}`, COMPANY.address].filter(Boolean).join(", ");

/** Cambia la fecha cuando cambie el texto: queda guardada con cada registro. */
export const LEGAL_VERSION = "2026-12-31";

interface Doc { draft: string; title: string; sections: [heading: string, text: string][] }

// BORRADOR: completar lo que está entre [corchetes] y revisarlo con un abogado antes de vender.
export const LEGAL: Record<Lang, { privacy: Doc; terms: Doc }> = {
  es: {
    privacy: {
      draft: `Borrador del ${LEGAL_VERSION}, pendiente de revisión legal.`,
      title: "Política de privacidad",
      sections: [
        ["Responsable", `${WHO}. Contacto para temas de datos: ${COMPANY.email}.`],
        ["Qué datos guardamos", "Tu correo y tu contraseña cifrada; de cada niño o niña: nombre, fecha de nacimiento, género (opcional), intereses, hábitos, rutina, calificaciones y notas que escribas. El idioma elegido y algunas preferencias quedan en tu navegador. Si decides subirlas: tu foto y la de tus peques, guardadas en un almacén privado que solo tu cuenta puede ver y que puedes borrar cuando quieras. Los logros que marques. Si activas los recordatorios: un identificador de tu celular para enviarlos, las horas que elijas, tu zona horaria y cuándo abriste la app por última vez. Si una familia invita a otra, anotamos quién invitó a quién."],
        ["Para qué", "Para sugerir actividades según la edad y los gustos, mostrar tu rutina y tu bitácora, y medir el uso de la app para mejorarla. No vendemos datos ni mostramos publicidad."],
        ["Datos de menores", "Solo una madre, padre o tutor mayor de edad puede registrarlos, y da su consentimiento al crear la cuenta. Puedes usar un apodo en vez del nombre."],
        ["Quién los procesa", "Los datos de la cuenta se guardan en Supabase, en servidores de Estados Unidos, y la app se aloja en Vercel. Esto implica una transferencia fuera de tu país. Si te suscribes, el pago lo procesa Mercado Pago: recibe tu correo de pago y los datos de la suscripción; nosotros no vemos ni guardamos tu tarjeta. Los recordatorios llegan a través del servicio de avisos de tu celular o navegador (Google, Apple, Mozilla o Microsoft) e incluyen el nombre o apodo de tu peque. Puedes desactivarlos en Familia."],
        ["Tus derechos", "Puedes ver, corregir y descargar tus datos desde la app, y borrarlos con «Eliminar mi cuenta». Para otras solicitudes (acceso, rectificación, cancelación y oposición) escribe a " + COMPANY.email + "."],
        ["Conservación", "Guardamos los datos mientras la cuenta exista. Al eliminarla se borran de la base de datos; las copias de seguridad, si las hay, caducan en un máximo de 30 días. Las hojas del Libro de Reclamaciones se conservan al menos 2 años, como exige la ley."],
      ],
    },
    terms: {
      draft: `Borrador del ${LEGAL_VERSION}, pendiente de revisión legal.`,
      title: "Términos de uso",
      sections: [
        ["El servicio", "PequeRutina propone rutinas y actividades sin pantallas para hacer en familia. Lo ofrece " + WHO + "."],
        ["Supervisión", "Las actividades se hacen con un adulto presente. Tú decides si cada una es adecuada y segura para tu peque y tu casa."],
        ["No es consejo médico", "Las sugerencias son generales. No sustituyen la opinión de un pediatra ni de un especialista en desarrollo infantil."],
        ["Tu cuenta", "Debes ser mayor de edad, cuidar tu contraseña y usar la app para tu familia."],
        ["Planes y precios", "Hay un plan gratis. Premium cuesta S/ 14.90 al mes o S/ 99 al año, en soles. La primera suscripción tiene 7 días gratis; si no cancelas antes, se cobra. Invitaciones entre familias: cuando la familia invitada (cuenta nueva) juega por primera vez, ambas reciben días de Premium de regalo; quien invita puede recibirlo hasta 6 veces. No se canjea por dinero y el programa puede cambiar o terminar."],
        ["Renovación y cancelación", "La suscripción se renueva sola cada mes o cada año hasta que la canceles desde la app (Perfil → Mi plan) o desde Mercado Pago. Al cancelar no hay más cobros y conservas Premium hasta el final del periodo ya pagado."],
        ["Devoluciones", "Puedes pedir la devolución hasta 7 días después de un cobro, escribiendo a " + COMPANY.email + " o en el Libro de Reclamaciones. Devolvemos el dinero por el mismo medio de pago en un máximo de 15 días calendario. Esto no limita los derechos que te da la ley. Disponible por ahora solo en Perú."],
        ["Contacto y reclamos", "Escribe a " + COMPANY.email + " o usa el Libro de Reclamaciones virtual (enlace al pie de la app). Respondemos en un máximo de 15 días hábiles."],
      ],
    },
  },
  pt: {
    privacy: {
      draft: `Rascunho de ${LEGAL_VERSION}, aguardando revisão jurídica.`,
      title: "Política de privacidade",
      sections: [
        ["Responsável", `${WHO}. Contato sobre dados: ${COMPANY.email}.`],
        ["Quais dados guardamos", "Seu e-mail e sua senha criptografada; de cada criança: nome, data de nascimento, gênero (opcional), interesses, hábitos, rotina, avaliações e notas que você escrever. O idioma e algumas preferências ficam no seu navegador. Se você decidir enviá-las: sua foto e a das crianças, guardadas em um armazenamento privado que só a sua conta vê e que você pode apagar quando quiser. As conquistas que você marcar. Se ativar os lembretes: um identificador do seu celular para enviá-los, os horários que escolher, seu fuso horário e quando abriu o app pela última vez. Se uma família convidar outra, registramos quem convidou quem."],
        ["Para quê", "Para sugerir atividades conforme a idade e os gostos, mostrar sua rotina e seu diário, e medir o uso do app para melhorá-lo. Não vendemos dados nem exibimos publicidade."],
        ["Dados de crianças", "Somente mãe, pai ou responsável maior de idade pode registrá-los, e consente ao criar a conta. Você pode usar um apelido em vez do nome."],
        ["Quem processa", "Os dados da conta ficam no Supabase, em servidores nos Estados Unidos, e o app é hospedado na Vercel. Isso envolve transferência para fora do seu país. Se você assinar, o pagamento é processado pelo Mercado Pago: ele recebe seu e-mail de pagamento e os dados da assinatura; não vemos nem guardamos seu cartão. Os lembretes chegam pelo serviço de notificações do seu celular ou navegador (Google, Apple, Mozilla ou Microsoft) e incluem o nome ou apelido da criança. Você pode desativá-los em Família."],
        ["Seus direitos", "Você pode ver, corrigir e baixar seus dados no app, e apagá-los com “Excluir minha conta”. Para outros pedidos, escreva para " + COMPANY.email + "."],
        ["Retenção", "Guardamos os dados enquanto a conta existir. Ao excluí-la, eles são apagados do banco de dados; as cópias de segurança, se houver, expiram em no máximo 30 dias. Os registros do Livro de Reclamações são guardados por pelo menos 2 anos, como exige a lei."],
      ],
    },
    terms: {
      draft: `Rascunho de ${LEGAL_VERSION}, aguardando revisão jurídica.`,
      title: "Termos de uso",
      sections: [
        ["O serviço", "O PequeRutina sugere rotinas e atividades sem telas para fazer em família. É oferecido por " + WHO + "."],
        ["Supervisão", "As atividades são feitas com um adulto presente. Você decide se cada uma é adequada e segura para a criança e a sua casa."],
        ["Não é orientação médica", "As sugestões são gerais. Não substituem a opinião de um pediatra ou especialista em desenvolvimento infantil."],
        ["Sua conta", "Você deve ser maior de idade, proteger sua senha e usar o app para a sua família."],
        ["Planos e preços", "Há um plano grátis. O Premium custa S/ 14,90 por mês ou S/ 99 por ano, em soles peruanos. A primeira assinatura tem 7 dias grátis; se não cancelar antes, há cobrança. Convites entre famílias: quando a família convidada (conta nova) brinca pela primeira vez, as duas recebem dias de Premium; quem convida pode receber até 6 vezes. Não vale dinheiro e o programa pode mudar ou terminar."],
        ["Renovação e cancelamento", "A assinatura renova sozinha até você cancelar no app (Perfil → Meu plano) ou no Mercado Pago. Ao cancelar não há novas cobranças e você mantém o Premium até o fim do período pago."],
        ["Reembolsos", "Você pode pedir reembolso até 7 dias depois de uma cobrança, escrevendo para " + COMPANY.email + " ou no Livro de Reclamações. Devolvemos pelo mesmo meio de pagamento em no máximo 15 dias corridos. Isso não limita os seus direitos legais. Por enquanto disponível apenas no Peru."],
        ["Contato e reclamações", "Escreva para " + COMPANY.email + " ou use o Livro de Reclamações virtual (link no rodapé do app). Respondemos em até 15 dias úteis."],
      ],
    },
  },
  en: {
    privacy: {
      draft: `Draft dated ${LEGAL_VERSION}, pending legal review.`,
      title: "Privacy Policy",
      sections: [
        ["Who is responsible", `${WHO}. Data contact: ${COMPANY.email}.`],
        ["What we store", "Your email and encrypted password; for each child: name, date of birth, gender (optional), interests, habits, routine, ratings and the notes you write. Your language and a few preferences stay in your browser. If you choose to upload them: your photo and your children's, kept in private storage that only your account can see and that you can delete at any time. The milestones you mark. If you turn on reminders: an identifier for your phone so we can send them, the times you choose, your time zone and when you last opened the app. If one family invites another, we record who invited whom."],
        ["Why", "To suggest activities by age and interests, show your routine and journal, and measure how the app is used to improve it. We don't sell data or show ads."],
        ["Children's data", "Only an adult parent or guardian may enter it, and consents when creating the account. You can use a nickname instead of a name."],
        ["Who processes it", "Account data is stored with Supabase on servers in the United States, and the app is hosted by Vercel. This involves a transfer outside your country. If you subscribe, Mercado Pago processes the payment: it receives your payment email and the subscription details; we never see or store your card. Reminders are delivered through your phone's or browser's notification service (Google, Apple, Mozilla or Microsoft) and include your child's name or nickname. You can turn them off under Family."],
        ["Your rights", "You can view, correct and download your data in the app, and erase it with “Delete my account”. For other requests, write to " + COMPANY.email + "."],
        ["Retention", "We keep data while the account exists. Deleting it removes the data from the database; backups, if any, expire within 30 days. Complaints Book records are kept for at least 2 years, as required by law."],
      ],
    },
    terms: {
      draft: `Draft dated ${LEGAL_VERSION}, pending legal review.`,
      title: "Terms of Use",
      sections: [
        ["The service", "PequeRutina suggests screen-free routines and activities for families. It is provided by " + WHO + "."],
        ["Supervision", "Activities are done with an adult present. You decide whether each one is suitable and safe for your child and home."],
        ["Not medical advice", "Suggestions are general. They don't replace a pediatrician or a child development specialist."],
        ["Your account", "You must be an adult, keep your password safe and use the app for your family."],
        ["Plans and prices", "There is a free plan. Premium costs S/ 14.90 per month or S/ 99 per year, in Peruvian soles. A first subscription includes 7 free days; unless you cancel before they end, you are charged. Family invitations: when the invited family (a new account) plays for the first time, both get free Premium days; the inviter can earn this up to 6 times. It has no cash value and the program may change or end."],
        ["Renewal and cancellation", "The subscription renews automatically until you cancel it in the app (Profile → My plan) or in Mercado Pago. After cancelling there are no more charges and you keep Premium until the end of the paid period."],
        ["Refunds", "You can ask for a refund up to 7 days after a charge, by writing to " + COMPANY.email + " or through the Complaints Book. We return the money to the same payment method within 15 calendar days at most. This does not limit your legal rights. Available only in Peru for now."],
        ["Contact and complaints", "Write to " + COMPANY.email + " or use the online Complaints Book (link at the bottom of the app). We reply within 15 business days."],
      ],
    },
  },
};
