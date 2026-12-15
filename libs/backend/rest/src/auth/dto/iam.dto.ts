import { IsEmail, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';
import { CredentialsBody } from './credentials.dto.js';

export class LoginBody extends CredentialsBody {
  @IsOptional()
  @Matches(/^\d{6}$/)
  code?: string;
}

export class EmailBody {
  @IsEmail()
  @MaxLength(254)
  email!: string;
}

export class AccountTokenBody {
  @Matches(/^[a-f0-9]{64}$/)
  token!: string;
}

export class ResetPasswordBody extends AccountTokenBody {
  @IsString()
  @Length(12, 128)
  password!: string;
}

export class TotpStartBody {
  @IsString()
  @Length(1, 128)
  password!: string;
}

export class TotpConfirmBody {
  @IsString()
  @MaxLength(2048)
  enrollment!: string;

  @Matches(/^\d{6}$/)
  code!: string;
}
