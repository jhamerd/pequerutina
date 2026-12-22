import type { Lang } from "./index";

/** Cambia la fecha cuando cambie el texto: queda guardada con cada registro. */
export const LEGAL_VERSION = "2026-12-22";

interface Doc { draft: string; title: string; sections: [heading: string, text: string][] }

// BORRADOR: completar lo que está entre [corchetes] y revisarlo con un abogado antes de vender.
export const LEGAL: Record<Lang, { privacy: Doc; terms: Doc }> = {
  es: {
    privacy: {
      draft: `Borrador del ${LEGAL_VERSION}, pendiente de revisión legal.`,
      title: "Política de privacidad",
      sections: [
        ["Responsable", "[Nombre o razón social, RUC y dirección]. Contacto para temas de datos: [correo]."],
        ["Qué datos guardamos", "Tu correo y tu contraseña cifrada; de cada niño o niña: nombre, fecha de nacimiento, género (opcional), intereses, hábitos, rutina, calificaciones y notas que escribas. El idioma elegido y algunas preferencias quedan en tu navegador."],
        ["Para qué", "Solo para sugerir actividades según la edad y los gustos, y mostrar tu rutina y tu bitácora. No vendemos datos ni mostramos publicidad."],
        ["Datos de menores", "Solo una madre, padre o tutor mayor de edad puede registrarlos, y da su consentimiento al crear la cuenta. Puedes usar un apodo en vez del nombre."],
        ["Quién los procesa", "Los datos de la cuenta se guardan en Supabase, en servidores de [país/región], y la app se aloja en [proveedor]. Esto puede implicar una transferencia fuera de tu país."],
        ["Tus derechos", "Puedes ver, corregir y descargar tus datos desde la app, y borrarlos con «Eliminar mi cuenta». Para otras solicitudes (acceso, rectificación, cancelación y oposición) escribe a [correo]."],
        ["Conservación", "Guardamos los datos mientras la cuenta exista. Al eliminarla se borran de la base de datos; las copias de seguridad caducan en [plazo]."],
      ],
    },
    terms: {
      draft: `Borrador del ${LEGAL_VERSION}, pendiente de revisión legal.`,
      title: "Términos de uso",
      sections: [
        ["El servicio", "PequeRutina propone rutinas y actividades sin pantallas para hacer en familia. Lo ofrece [nombre o razón social]."],
        ["Supervisión", "Las actividades se hacen con un adulto presente. Tú decides si cada una es adecuada y segura para tu peque y tu casa."],
        ["No es consejo médico", "Las sugerencias son generales. No sustituyen la opinión de un pediatra ni de un especialista en desarrollo infantil."],
        ["Tu cuenta", "Debes ser mayor de edad, cuidar tu contraseña y usar la app para tu familia."],
        ["Pagos", "Hoy la app no cobra. Antes de cobrar publicaremos precio, renovación, cancelación y devoluciones."],
        ["Contacto y reclamos", "Escribe a [correo]. [Enlace al libro de reclamaciones]."],
      ],
    },
  },
  pt: {
    privacy: {
      draft: `Rascunho de ${LEGAL_VERSION}, aguardando revisão jurídica.`,
      title: "Política de privacidade",
      sections: [
        ["Responsável", "[Nome ou razão social, documento e endereço]. Contato sobre dados: [e-mail]."],
        ["Quais dados guardamos", "Seu e-mail e sua senha criptografada; de cada criança: nome, data de nascimento, gênero (opcional), interesses, hábitos, rotina, avaliações e notas que você escrever. O idioma e algumas preferências ficam no seu navegador."],
        ["Para quê", "Só para sugerir atividades conforme a idade e os gostos, e mostrar sua rotina e seu diário. Não vendemos dados nem exibimos publicidade."],
        ["Dados de crianças", "Somente mãe, pai ou responsável maior de idade pode registrá-los, e consente ao criar a conta. Você pode usar um apelido em vez do nome."],
        ["Quem processa", "Os dados da conta ficam no Supabase, em servidores em [país/região], e o app é hospedado em [provedor]. Isso pode envolver transferência para fora do seu país."],
        ["Seus direitos", "Você pode ver, corrigir e baixar seus dados no app, e apagá-los com “Excluir minha conta”. Para outros pedidos, escreva para [e-mail]."],
        ["Retenção", "Guardamos os dados enquanto a conta existir. Ao excluí-la, eles são apagados do banco de dados; as cópias de segurança expiram em [prazo]."],
      ],
    },
    terms: {
      draft: `Rascunho de ${LEGAL_VERSION}, aguardando revisão jurídica.`,
      title: "Termos de uso",
      sections: [
        ["O serviço", "O PequeRutina sugere rotinas e atividades sem telas para fazer em família. É oferecido por [nome ou razão social]."],
        ["Supervisão", "As atividades são feitas com um adulto presente. Você decide se cada uma é adequada e segura para a criança e a sua casa."],
        ["Não é orientação médica", "As sugestões são gerais. Não substituem a opinião de um pediatra ou especialista em desenvolvimento infantil."],
        ["Sua conta", "Você deve ser maior de idade, proteger sua senha e usar o app para a sua família."],
        ["Pagamentos", "Hoje o app não cobra. Antes de cobrar, publicaremos preço, renovação, cancelamento e reembolso."],
        ["Contato e reclamações", "Escreva para [e-mail]."],
      ],
    },
  },
  en: {
    privacy: {
      draft: `Draft dated ${LEGAL_VERSION}, pending legal review.`,
      title: "Privacy Policy",
      sections: [
        ["Who is responsible", "[Name or company, tax ID and address]. Data contact: [email]."],
        ["What we store", "Your email and encrypted password; for each child: name, date of birth, gender (optional), interests, habits, routine, ratings and the notes you write. Your language and a few preferences stay in your browser."],
        ["Why", "Only to suggest activities by age and interests, and to show your routine and journal. We don't sell data or show ads."],
        ["Children's data", "Only an adult parent or guardian may enter it, and consents when creating the account. You can use a nickname instead of a name."],
        ["Who processes it", "Account data is stored with Supabase on servers in [country/region], and the app is hosted by [provider]. This may involve a transfer outside your country."],
        ["Your rights", "You can view, correct and download your data in the app, and erase it with “Delete my account”. For other requests, write to [email]."],
        ["Retention", "We keep data while the account exists. Deleting it removes the data from the database; backups expire within [period]."],
      ],
    },
    terms: {
      draft: `Draft dated ${LEGAL_VERSION}, pending legal review.`,
      title: "Terms of Use",
      sections: [
        ["The service", "PequeRutina suggests screen-free routines and activities for families. It is provided by [name or company]."],
        ["Supervision", "Activities are done with an adult present. You decide whether each one is suitable and safe for your child and home."],
        ["Not medical advice", "Suggestions are general. They don't replace a pediatrician or a child development specialist."],
        ["Your account", "You must be an adult, keep your password safe and use the app for your family."],
        ["Payments", "The app doesn't charge today. Before it does, we'll publish price, renewal, cancellation and refunds."],
        ["Contact and complaints", "Write to [email]."],
      ],
    },
  },
};
