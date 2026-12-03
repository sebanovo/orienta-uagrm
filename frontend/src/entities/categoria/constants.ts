import {
  BookOpen,
  Building2,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  SquareParking,
  Users,
  Utensils,
} from "lucide-react";

import type { Categoria } from "./types";

export const CATEGORIAS: readonly Categoria[] = [
  {
    id: "facultades",
    nombre: "Facultades",
    // PLACEHOLDER: cantidad de la maqueta, por confirmar.
    descripcion: "18 Facultades, decanatos y pabellones de aulas",
    icono: GraduationCap,
    tono: "azul",
  },
  {
    id: "bibliotecas",
    nombre: "Bibliotecas",
    descripcion: "Biblioteca Central y bibliotecas especializadas de carrera",
    icono: BookOpen,
    tono: "marino",
  },
  {
    id: "laboratorios",
    nombre: "Laboratorios",
    descripcion: "Cómputo, bioquímica, física y química",
    icono: FlaskConical,
    tono: "verde",
  },
  {
    id: "comedores",
    nombre: "Comedores",
    descripcion: "Comedor universitario central y quioscos autorizados",
    icono: Utensils,
    tono: "carmesi",
  },
  {
    id: "parqueos-banos",
    nombre: "Parqueos y Baños",
    descripcion: "Estacionamientos para estudiantes, docentes y sanitarios",
    icono: SquareParking,
    tono: "verde",
  },
  {
    id: "fup",
    nombre: "FUP y Asociaciones Docentes",
    descripcion: "Sede FUP, asociaciones facultativas y atención gremial",
    icono: Users,
    tono: "violeta",
    capa: 7,
    // Quitar cuando la capa 7 tenga datos reales.
    enDesarrollo: true,
  },
  {
    id: "oficinas",
    nombre: "Oficinas Administrativas",
    descripcion: "DAF, Vicerrectorado, Registros, Trámites y Títulos",
    icono: Building2,
    tono: "marino",
  },
  {
    id: "salud-bienestar",
    nombre: "Servicios Médicos y Bienestar",
    descripcion:
      "Seguro universitario estudiantil, enfermería y áreas deportivas",
    icono: HeartPulse,
    tono: "rojo",
  },
];
