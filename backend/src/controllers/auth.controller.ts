import { Request, Response } from "express";
import { AuthRequest } from "../middleware/auth";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../lib/prisma";

const registrationEmail = z.string().trim().pipe(z.email());

export async function register(req: Request, res: Response) {
  const { email: rawEmail, senha } = req.body ?? {};


  if (!rawEmail || !senha) {
    res.status(400).json({ error: "Email e senha são obrigatórios" });
    return;
  }

  const parsed = registrationEmail.safeParse(rawEmail);
  if (!parsed.success) {
    res.status(400).json({ error: "Informe um e-mail válido, como voce@exemplo.com." });
    return;
  }
  const email = parsed.data;


  const jaExiste = await prisma.user.findUnique({ where: { email } });
  if (jaExiste) {
    res.status(400).json({ error: "Email já cadastrado" });
    return;
  }


  const hash = await bcrypt.hash(senha, 12);
  const user = await prisma.user.create({
    data: { email, senha: hash },
  });


  const token = jwt.sign(
    { userId: user.id },
    process.env["JWT_SECRET"] ?? "",
    { expiresIn: "7d" }
  );


  res.status(201).json({ token });
}

export async function login(req: Request, res: Response) {
  const { email, senha } = req.body;


  if (!email || !senha) {
    res.status(400).json({ error: "Email e senha são obrigatórios" });
    return;
  }


  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    res.status(401).json({ error: "Credenciais inválidas" });
    return;
  }


  const senhaCorreta = await bcrypt.compare(senha, user.senha);
  if (!senhaCorreta) {
    res.status(401).json({ error: "Credenciais inválidas" });
    return;
  }


  const token = jwt.sign(
    { userId: user.id },
    process.env["JWT_SECRET"] ?? "",
    { expiresIn: "7d" }
  );


  res.json({ token });
}

export async function getProfile(req: AuthRequest, res: Response) {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select: { id: true, email: true, createdAt: true },
  });

  if (!user) {
    res.status(404).json({ error: "Usuário não encontrado" });
    return;
  }

  res.json(user);
}
