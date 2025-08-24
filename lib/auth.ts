import NextAuth, { NextAuthOptions } from "next-auth"
import GithubProvider from "next-auth/providers/github"
import CredentialsProvider from "next-auth/providers/credentials";
import { connectedToDatabase } from "./db";
import User from "@/models/User";
import bcrypt from "bcryptjs";

export const authOptions: NextAuthOptions = {
    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                 email: { label: "Email", type: "text", placeholder: "jsmith@example.com" },
                  password: { label: "Password", type: "password" }
             },
              async authorize(credentials) {
                if(!credentials?.email || !credentials?.password) {
                   throw new Error("Invalid credentials");
                }
                try{
                  await connectedToDatabase();
                const user = await User.findOne({ email: credentials.email, password: credentials.password });
                if(!user) {
                  throw new Error("User not found ");
                }
            const isValid = await bcrypt.compare(credentials.password, user.password);
            if(!isValid) {
              throw new Error("Invalid email and password");
            }
            return {
                  id: user._id.toString(),
                  email: user.email,
               }
        }catch(error) {
            console.log("Authorize error", error);
          throw new Error("Invalid email and password");
        }
      }
    }),

  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
      }
      return session;
    }
  },
  pages: {
    signIn: '/auth/login',
    signOut: '/auth/logout',
    error: '/auth/login',
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET,
};
