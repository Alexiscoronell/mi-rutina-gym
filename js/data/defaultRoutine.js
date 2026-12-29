// =========================================================
// RUTINA ORIGINAL DEL PDF (DÍAS 1 A 6 - LUNES A SÁBADO)
// JS Day mapping: 1=Lunes, 2=Martes, 3=Miércoles, 4=Jueves, 5=Viernes, 6=Sábado, 0=Domingo
// =========================================================

export const DAY_META = [
  { dayId: 1, short: "Lun", label: "Lunes" },
  { dayId: 2, short: "Mar", label: "Martes" },
  { dayId: 3, short: "Mié", label: "Miércoles" },
  { dayId: 4, short: "Jue", label: "Jueves" },
  { dayId: 5, short: "Vie", label: "Viernes" },
  { dayId: 6, short: "Sáb", label: "Sábado" },
  { dayId: 0, short: "Dom", label: "Domingo" }
];

export function getDefaultRoutine() {
  return {
    planName: "Rutina de Gimnasio: 5 a 6 Días (90 min)",
    goal: "Bajar de peso, tonificar y ganar fuerza",
    days: {
      1: {
        dayId: 1,
        dayName: "Lunes",
        shortLabel: "Día 1",
        title: "Pierna A (Cuádriceps, Glúteo y Aductores)",
        duration: "~90 min",
        optional: false,
        warmup:
          "10 min: 5 min bici o cinta suave + movilidad de cadera, rodillas y tobillos + 1 serie liviana del primer ejercicio.",
        cooldown:
          "20 min de caminata inclinada en cinta a ritmo moderado + 5 min de estiramientos (cuádriceps, glúteos, cara interna y gemelos).",
        exercises: [
          {
            id: "d1-ex1",
            name: "Sentadilla en máquina Hack o Goblet Squat",
            muscle: "Cuádriceps / Glúteo",
            setsReps: "4 x 8-10",
            restText: "90-120 s",
            restSeconds: 90,
            notes: "Espalda firme y bajada controlada",
            hasWeight: true,
            gifUrl: "assets/gifs/sentadilla-goblet.gif"
          },
          {
            id: "d1-ex2",
            name: "Prensa de piernas (pies a altura media)",
            muscle: "Cuádriceps / Glúteo",
            setsReps: "3-4 x 10-12",
            restText: "90 s",
            restSeconds: 90,
            notes: "Sin bloquear las rodillas al estirar",
            hasWeight: true,
            gifUrl: "assets/gifs/prensa-de-piernas.gif"
          },
          {
            id: "d1-ex3",
            name: "Zancadas hacia atrás con mancuernas",
            muscle: "Cuádriceps / Glúteo",
            setsReps: "3 x 10/pierna",
            restText: "75-90 s",
            restSeconds: 75,
            notes: "Ambos pies en el suelo; empujá con el talón",
            hasWeight: true,
            gifUrl: "assets/gifs/zancada-hacia-atras.gif"
          },
          {
            id: "d1-ex4",
            name: "Extensión de cuádriceps en máquina",
            muscle: "Cuádriceps",
            setsReps: "3 x 12-15",
            restText: "60-75 s",
            restSeconds: 60,
            notes: "Sostené 1 segundo arriba apretando el muslo",
            hasWeight: true,
            gifUrl: "assets/gifs/extension-de-cuadriceps.gif"
          },
          {
            id: "d1-ex5",
            name: "Abductores en máquina (sentada)",
            muscle: "Glúteo medio",
            setsReps: "3 x 15",
            restText: "60 s",
            restSeconds: 60,
            notes: "Abrí y cerrá controlado, sin rebotar",
            hasWeight: true,
            gifUrl: "assets/gifs/abductores-en-maquina.gif"
          },
          {
            id: "d1-ex6",
            name: "Aductores en máquina",
            muscle: "Aductores",
            setsReps: "3 x 15",
            restText: "60 s",
            restSeconds: 60,
            notes: "Juntás las piernas (cara interna del muslo)",
            hasWeight: true,
            gifUrl: "assets/gifs/aductores-en-maquina.gif"
          },
          {
            id: "d1-ex7",
            name: "Gemelos de pie o en prensa",
            muscle: "Gemelos",
            setsReps: "4 x 15-20",
            restText: "45-60 s",
            restSeconds: 60,
            notes: "Rango completo, pausá 1 segundo abajo",
            hasWeight: true,
            gifUrl: "assets/gifs/gemelos-de-pie.gif"
          },
          {
            id: "d1-ex8",
            name: "Sentadilla en pared (wall sit)",
            muscle: "Cuádriceps (isométrico)",
            setsReps: "2 x 30-40 s",
            restText: "60 s",
            restSeconds: 60,
            notes: "Espalda pegada a la pared, rodillas a 90°",
            hasWeight: false,
            gifUrl: "assets/gifs/sentadilla-en-pared.gif"
          }
        ]
      },

      2: {
        dayId: 2,
        dayName: "Martes",
        shortLabel: "Día 2",
        title: "Empuje (Pecho, Hombros y Tríceps) + Core",
        duration: "~90 min",
        optional: false,
        warmup:
          "10 min: 5 min elíptica o bici + círculos de brazos, hombros y muñecas + 1 serie liviana de press inclinado.",
        cooldown:
          "19 min de elíptica o bici fija a ritmo sostenido + 5 min de estiramientos (pecho, hombros y tríceps).",
        exercises: [
          {
            id: "d2-ex1",
            name: "Press de pecho inclinado (mancuernas o máquina)",
            muscle: "Pecho superior",
            setsReps: "4 x 8-10",
            restText: "90 s",
            restSeconds: 90,
            notes: "Bajada controlada, hombros pegados al banco",
            hasWeight: true,
            gifUrl: "assets/gifs/press-inclinado.gif"
          },
          {
            id: "d2-ex2",
            name: "Press de pecho plano (máquina o mancuernas)",
            muscle: "Pecho",
            setsReps: "3 x 10-12",
            restText: "90 s",
            restSeconds: 90,
            notes: "Empujá firme sin despegar la espalda alta",
            hasWeight: true,
            gifUrl: "assets/gifs/press-plano.gif"
          },
          {
            id: "d2-ex3",
            name: "Aperturas en máquina (Pec Deck)",
            muscle: "Pecho",
            setsReps: "3 x 12-15",
            restText: "60-75 s",
            restSeconds: 60,
            notes: "Juntá los brazos al frente como un abrazo",
            hasWeight: true,
            gifUrl: "assets/gifs/aperturas-pec-deck.gif"
          },
          {
            id: "d2-ex4",
            name: "Press militar sentado (mancuernas o máquina)",
            muscle: "Hombros",
            setsReps: "3 x 10-12",
            restText: "75-90 s",
            restSeconds: 75,
            notes: "Abdomen firme para no arquear la cintura",
            hasWeight: true,
            gifUrl: "assets/gifs/press-militar-sentado.gif"
          },
          {
            id: "d2-ex5",
            name: "Vuelos laterales con mancuernas",
            muscle: "Hombro lateral",
            setsReps: "3-4 x 12-15",
            restText: "60 s",
            restSeconds: 60,
            notes: "Peso liviano-moderado, sin balancearte",
            hasWeight: true,
            gifUrl: "assets/gifs/vuelos-laterales.gif"
          },
          {
            id: "d2-ex6",
            name: "Extensión de tríceps en polea alta (soga o barra)",
            muscle: "Tríceps",
            setsReps: "3 x 12-15",
            restText: "60 s",
            restSeconds: 60,
            notes: "Codos fijos pegados a las costillas",
            hasWeight: true,
            gifUrl: "assets/gifs/triceps-en-polea-alta.gif"
          },
          {
            id: "d2-ex7",
            name: "Extensión de tríceps sobre la cabeza",
            muscle: "Tríceps",
            setsReps: "3 x 12-15",
            restText: "60 s",
            restSeconds: 60,
            notes: "Mancuerna a dos manos o soga detrás de la cabeza",
            hasWeight: true,
            gifUrl: "assets/gifs/triceps-sobre-la-cabeza.gif"
          },
          {
            id: "d2-ex8",
            name: "Core: Plancha frontal + Crunch en colchoneta",
            muscle: "Core / Abdomen",
            setsReps: "3 x (30-40 s / 12-15)",
            restText: "45 s",
            restSeconds: 45,
            notes: "Apretando abdomen y cuidando el cuello",
            hasWeight: false,
            gifUrl: "assets/gifs/plancha-frontal.gif"
          }
        ]
      },

      3: {
        dayId: 3,
        dayName: "Miércoles",
        shortLabel: "Día 3",
        title: "Tirón (Espalda, Bíceps y Postura) + Core",
        duration: "~90 min",
        optional: false,
        warmup:
          "10 min: 5 min bici, elíptica o cinta + movilidad de espalda alta y hombros + 1 serie liviana de jalón al pecho.",
        cooldown:
          "17 min de caminata inclinada o bici fija a ritmo moderado + 5 min de estiramientos (espalda alta, dorsales y bíceps).",
        exercises: [
          {
            id: "d3-ex1",
            name: "Jalón al pecho en polea",
            muscle: "Espalda / Dorsales",
            setsReps: "4 x 8-10",
            restText: "90 s",
            restSeconds: 90,
            notes: "Llevá la barra hacia la parte alta del pecho",
            hasWeight: true,
            gifUrl: "assets/gifs/jalon-al-pecho.gif"
          },
          {
            id: "d3-ex2",
            name: "Remo en máquina con apoyo en pecho (o polea baja)",
            muscle: "Espalda media",
            setsReps: "3-4 x 10-12",
            restText: "90 s",
            restSeconds: 90,
            notes: "Apretá las escápulas atrás en cada repetición",
            hasWeight: true,
            gifUrl: "assets/gifs/remo-con-apoyo.gif"
          },
          {
            id: "d3-ex3",
            name: "Pullover en polea alta (brazos extendidos)",
            muscle: "Dorsales",
            setsReps: "3 x 12-15",
            restText: "60 s",
            restSeconds: 60,
            notes: "Codos fijos; llevá las manos hacia los muslos",
            hasWeight: true,
            gifUrl: "assets/gifs/pullover-en-polea-alta.gif"
          },
          {
            id: "d3-ex4",
            name: "Face pull en polea con soga",
            muscle: "Postura / Hombro posterior",
            setsReps: "3 x 12-15",
            restText: "60 s",
            restSeconds: 60,
            notes: "Tirando hacia la frente/orejas, codos abiertos",
            hasWeight: true,
            gifUrl: "assets/gifs/face-pull-con-soga.gif"
          },
          {
            id: "d3-ex5",
            name: "Aperturas posteriores (Pec Deck inverso)",
            muscle: "Hombro posterior / Espalda alta",
            setsReps: "3 x 12-15",
            restText: "60 s",
            restSeconds: 60,
            notes: "Sentada mirando al respaldo, abrís atrás",
            hasWeight: true,
            gifUrl: "assets/gifs/pec-deck-inverso.gif"
          },
          {
            id: "d3-ex6",
            name: "Curl de bíceps con mancuernas (alternado)",
            muscle: "Bíceps",
            setsReps: "3 x 10-12",
            restText: "60 s",
            restSeconds: 60,
            notes: "Palmas arriba, codos quietos al costado",
            hasWeight: true,
            gifUrl: "assets/gifs/curl-de-biceps.gif"
          },
          {
            id: "d3-ex7",
            name: "Curl martillo o en polea baja",
            muscle: "Bíceps / Braquial",
            setsReps: "3 x 12-15",
            restText: "60 s",
            restSeconds: 60,
            notes: "Palmas enfrentadas (mancuernas) o barra recta",
            hasWeight: true,
            gifUrl: "assets/gifs/curl-martillo.gif"
          },
          {
            id: "d3-ex8",
            name: "Core: Plancha frontal + Dead bug (o crunch)",
            muscle: "Core / Abdomen",
            setsReps: "3 x (30-45 s / 10-12)",
            restText: "45 s",
            restSeconds: 45,
            notes: "Espalda baja siempre pegada a la colchoneta",
            hasWeight: false,
            gifUrl: "assets/gifs/dead-bug.gif"
          }
        ]
      },

      4: {
        dayId: 4,
        dayName: "Jueves",
        shortLabel: "Día 4",
        title: "Pierna B (Glúteo e Isquiotibiales)",
        duration: "~90 min",
        optional: false,
        warmup:
          "10 min: 5 min cinta o bici + movilidad de cadera e isquiotibiales + 1 serie liviana de puente de glúteo sin peso.",
        cooldown:
          "20 min de caminata moderada en cinta o bici fija (resistencia suave) + 5 min de estiramientos (glúteos, isquiotibiales y zona lumbar).",
        exercises: [
          {
            id: "d4-ex1",
            name: "Hip thrust (máquina, barra o banco)",
            muscle: "Glúteo",
            setsReps: "4 x 8-10",
            restText: "90-120 s",
            restSeconds: 90,
            notes: "Pausá 1 segundo arriba apretando glúteos",
            hasWeight: true,
            gifUrl: "assets/gifs/hip-thrust.gif"
          },
          {
            id: "d4-ex2",
            name: "Peso muerto rumano (mancuernas o barra)",
            muscle: "Isquiotibiales / Glúteo",
            setsReps: "3 x 10-12",
            restText: "90 s",
            restSeconds: 90,
            notes: "Cadera hacia atrás, espalda siempre recta",
            hasWeight: true,
            gifUrl: "assets/gifs/peso-muerto-rumano.gif"
          },
          {
            id: "d4-ex3",
            name: "Curl femoral tumbado o sentado",
            muscle: "Isquiotibiales",
            setsReps: "3 x 12-15",
            restText: "60-75 s",
            restSeconds: 60,
            notes: "Rodillo arriba de talones; cadera quieta",
            hasWeight: true,
            gifUrl: "assets/gifs/curl-femoral.gif"
          },
          {
            id: "d4-ex4",
            name: "Sentadilla búlgara o subida al cajón",
            muscle: "Glúteo / Cuádriceps",
            setsReps: "3 x 8-10/pierna",
            restText: "75-90 s",
            restSeconds: 75,
            notes: "Pie trasero elevado (búlgara) o subir al banco",
            hasWeight: true,
            gifUrl: "assets/gifs/sentadilla-bulgara.gif"
          },
          {
            id: "d4-ex5",
            name: "Patada de glúteo en polea baja",
            muscle: "Glúteo",
            setsReps: "3 x 12-15/pierna",
            restText: "60 s",
            restSeconds: 60,
            notes: "Tronco estable, sin arquear la cintura",
            hasWeight: true,
            gifUrl: "assets/gifs/patada-en-polea-baja.gif"
          },
          {
            id: "d4-ex6",
            name: "Puente de glúteo en colchoneta",
            muscle: "Glúteo",
            setsReps: "3 x 15",
            restText: "45-60 s",
            restSeconds: 60,
            notes: "Sin peso o con un disco liviano en la cadera",
            hasWeight: true,
            gifUrl: "assets/gifs/puente-de-gluteo.gif"
          },
          {
            id: "d4-ex7",
            name: "Abductores en máquina",
            muscle: "Glúteo medio",
            setsReps: "3 x 15-20",
            restText: "60 s",
            restSeconds: 60,
            notes: "Inclinando apenas el torso hacia adelante",
            hasWeight: true,
            gifUrl: "assets/gifs/abductores-en-maquina.gif"
          },
          {
            id: "d4-ex8",
            name: "Gemelos sentado o en prensa",
            muscle: "Gemelos",
            setsReps: "3 x 15",
            restText: "45-60 s",
            restSeconds: 60,
            notes: "Bajada lenta y pausada",
            hasWeight: true,
            gifUrl: "assets/gifs/gemelos-de-pie.gif"
          }
        ]
      },

      5: {
        dayId: 5,
        dayName: "Viernes",
        shortLabel: "Día 5",
        title: "Tren Superior Completo (Tonificación) + Core",
        duration: "~90 min",
        optional: false,
        warmup:
          "10 min: 5 min elíptica o bici + movilidad de hombros, pecho y espalda + 1 serie liviana de remo.",
        cooldown:
          "18 min de caminata inclinada en cinta + 5 min de estiramientos (pecho, espalda, hombros y brazos).",
        exercises: [
          {
            id: "d5-ex1",
            name: "Remo a un brazo con mancuerna (en banco)",
            muscle: "Espalda",
            setsReps: "3 x 10-12/lado",
            restText: "60-75 s",
            restSeconds: 60,
            notes: "Llevá la mancuerna hacia la cadera",
            hasWeight: true,
            gifUrl: "assets/gifs/remo-a-un-brazo.gif"
          },
          {
            id: "d5-ex2",
            name: "Press de hombros (máquina o mancuernas)",
            muscle: "Hombros",
            setsReps: "3 x 12",
            restText: "60-75 s",
            restSeconds: 60,
            notes: "Movimiento vertical controlado",
            hasWeight: true,
            gifUrl: "assets/gifs/press-militar-sentado.gif"
          },
          {
            id: "d5-ex3",
            name: "Aperturas en máquina (Pec Deck)",
            muscle: "Pecho",
            setsReps: "3 x 12-15",
            restText: "60 s",
            restSeconds: 60,
            notes: "Buen estiramiento sin forzar hombros",
            hasWeight: true,
            gifUrl: "assets/gifs/aperturas-pec-deck.gif"
          },
          {
            id: "d5-ex4",
            name: "Jalón al pecho agarre cerrado o supino",
            muscle: "Espalda / Bíceps",
            setsReps: "3 x 12",
            restText: "60-75 s",
            restSeconds: 60,
            notes: "Palmas mirándote o agarre triángulo",
            hasWeight: true,
            gifUrl: "assets/gifs/jalon-agarre-cerrado.gif"
          },
          {
            id: "d5-ex5",
            name: "Press de pecho en máquina sentada",
            muscle: "Pecho",
            setsReps: "3 x 12",
            restText: "60 s",
            restSeconds: 60,
            notes: "Empuje guiado horizontal y cómodo",
            hasWeight: true,
            gifUrl: "assets/gifs/press-pecho-en-maquina.gif"
          },
          {
            id: "d5-ex6",
            name: "Superserie: Vuelos laterales + Curl de bíceps",
            muscle: "Hombros + Bíceps",
            setsReps: "3 x (15 + 12)",
            restText: "60-75 s",
            restSeconds: 60,
            notes: "Uno seguido del otro antes de descansar",
            hasWeight: true,
            gifUrl: "assets/gifs/vuelos-laterales.gif"
          },
          {
            id: "d5-ex7",
            name: "Fondos en banco o patada de tríceps en polea",
            muscle: "Tríceps",
            setsReps: "3 x 12-15",
            restText: "60 s",
            restSeconds: 60,
            notes: "Estirá bien el brazo atrás al finalizar",
            hasWeight: true,
            gifUrl: "assets/gifs/fondos-en-banco.gif"
          },
          {
            id: "d5-ex8",
            name: "Face pull suave con soga",
            muscle: "Postura",
            setsReps: "2-3 x 15",
            restText: "45-60 s",
            restSeconds: 45,
            notes: "Peso liviano para cerrar cuidando postura",
            hasWeight: true,
            gifUrl: "assets/gifs/face-pull-con-soga.gif"
          },
          {
            id: "d5-ex9",
            name: "Core: Elevaciones de piernas + Plancha lateral + Bird-dog",
            muscle: "Core / Abdomen",
            setsReps: "3 x (12 / 25-30 s)",
            restText: "45 s",
            restSeconds: 45,
            notes: "Plancha a ambos lados; bird-dog 2 x 10/lado",
            hasWeight: false,
            gifUrl: "assets/gifs/bird-dog.gif"
          }
        ]
      },

      6: {
        dayId: 6,
        dayName: "Sábado",
        shortLabel: "Día 6 (Opcional)",
        title: "Cardio + Core Completo + Movilidad",
        duration: "~90 min",
        optional: true,
        warmup: "5 min: Caminata suave en plano o bici sin carga.",
        cooldown: "Hidratación y respiración profunda al cerrar los 20 min de movilidad.",
        exercises: [
          {
            id: "d6-ex1",
            name: "Cardio parte 1: Caminata inclinada en cinta",
            muscle: "Cardio",
            setsReps: "25 min",
            restText: "60 s",
            restSeconds: 60,
            notes: "Inclinación 6-10% a 4,5-5,5 km/h (ritmo activo)",
            hasWeight: false,
            gifUrl: "assets/gifs/caminata-inclinada.gif"
          },
          {
            id: "d6-ex2",
            name: "Cardio parte 2: Elíptica o bici fija",
            muscle: "Cardio",
            setsReps: "20 min",
            restText: "60 s",
            restSeconds: 60,
            notes: "Ritmo moderado (podés decir frases cortas)",
            hasWeight: false,
            gifUrl: "assets/gifs/eliptica-bici.gif"
          },
          {
            id: "d6-ex3",
            name: "Circuito de Core (3 vueltas, desc. 60 s)",
            muscle: "Core completo",
            setsReps: "~20 min (3 vueltas)",
            restText: "60 s",
            restSeconds: 60,
            notes:
              "Plancha frontal (40 s), Bird-dog (10/lado), Crunch bicicleta (15/lado), Dead bug (10/lado), Puente isométrico (30 s)",
            hasWeight: false,
            gifUrl: "assets/gifs/crunch-bicicleta.gif"
          },
          {
            id: "d6-ex4",
            name: "Movilidad y estiramientos largos",
            muscle: "Movilidad / Recuperación",
            setsReps: "~20 min",
            restText: "0 s",
            restSeconds: 0,
            notes: "Cadera, isquiotibiales, cuádriceps, columna, pecho y hombros",
            hasWeight: false,
            gifUrl: "assets/gifs/movilidad-estiramientos.gif"
          }
        ]
      }
    }
  };
}
