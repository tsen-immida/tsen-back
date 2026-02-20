import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail", // 사용할 메일 서비스
  auth: {
    user: process.env.EMAIL_USER, // 내 이메일 주소
    pass: process.env.EMAIL_PASS, // 앱 비밀번호
  },
});

export const sendResetEmail = async (email, resetToken) => {
  const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

  const mailOptions = {
    from: `"TSEN 팀" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "[TSEN] 비밀번호 재설정 안내드립니다.",
    html: `
        <h3>비밀번호를 잊으셨나요?</h3>
        <p>아래 버튼을 클릭하여 비밀번호를 재설정해 주세요. 본 링크는 15분간 유효합니다.</p>
        <a href="${resetLink}" style="padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px;">비밀번호 재설정하기</a>
        <p>만약 본인이 요청하지 않으셨다면 이 메일을 무시하셔도 됩니다.</p>
      `,
  };

  return transporter.sendMail(mailOptions);
};
