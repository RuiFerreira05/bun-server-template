import { Type } from "typebox";

export const userDTO = Type.Object({
    id: Type.String({ format: "uuid" }),
    display_name: Type.String(),
    real_name: Type.String(),
    email: Type.String({ format: "email" }),
    emailVerified: Type.Boolean(),
    profile_picture_url: Type.Union([Type.String(), Type.Null()]),
});
export type userDTOType = Type.Static<typeof userDTO>;
