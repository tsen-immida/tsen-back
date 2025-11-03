# TRANSCENDENCE_DB 설계

## TABLES

1. users (유저)
2. oauth_accounts (OAuth)
3. refresh_tokens (JWT)
4. tournaments (게임방)
5. tournament_participants (방 참가자)
6. tournament_matches (대진표, 3명 이상만? 부전승?)
7. games (완료된 게임 기록)
8. user_stats (유저 통계 요약)
9. friendships (친구, 선택)

## Fields

### **users (유저)**

- user_id
- password
- username
- email
- profile_image (할지 안할지 모름)
- 2fa_enabled
- 2fa_secret
- is_online

### **oauth_accounts (OAuth)**

- oauth_id
- user \_id
- provider (google, github….)
- provider_email
- provider_id

### **refresh_tokens (JWT)**

### **tournaments (게임방)**

- tournament_id
- host_id
- max_users
- min_users
- current_users
- is_public
- password
- title
- status

### **tournament_participants (방 참가자)**

- participant_id
- tournament_id
- user_id
- is_host
- is_ready
- seed
- final_rank

### **tournament_matches (대진표, 4명 이상만)**

- tournament_id
- game_id
- round
- match_number
- player1_id
- player2_id
- winner_id
- status

### **games (게임 끝난 결과)**

- player1_id
- player2_id
- player1_score
- player2_score
- winner_id
- tournament_id
- tournament_match_id

### **user_stats (유저 통계 요약)**

- user_id
- total_games
- total_wins
- total_losses
- total_draw
- total_score_for
- total_score_against
- tournaments_played
- tournaments_won
