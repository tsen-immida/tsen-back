# DB 설계

**Users**

|     | **필드명**    | **데이터 타입** | **길이** | **조건**            | **설명**                                      |
| --- | ------------- | --------------- | -------- | ------------------- | --------------------------------------------- |
| 🔑  | user_id       | INT             | -        | **PK**, NOT NULL    | `Users` 고유 식별자                           |
|     | nickname      | TEXT            | 50       | NOT NULL            | 유저 이름, ❗중복 불가로 할 건지              |
|     | password      | TEXT            |          | NULLABLE            | 해시로 저장                                   |
|     | email         | TEXT            |          | NOT NULL            | ❗중복 불가로 할 건지                         |
| ❓  | profile_image |                 |          |                     | ❗할지 안할지 잘 모름                         |
|     | twoFA_enabled | INT             | -        | NOT NULL, DEFAULT 0 |
|     | twoFA_secret  | TEXT            |          |                     |                                               |
| ❌  | ~~is_online~~ |                 |          |                     | ❌실시간으로 바뀌는 상태 관리는 웹소켓이 적합 |
| 🔑  | following_id  |                 |          | **FK**              |                                               |

---

<br><br>

**~~Friend~~**

|     | **필드명** | **데이터 타입** | **길이** | **조건** | **설명**                          |
| --- | ---------- | --------------- | -------- | -------- | --------------------------------- |
| 🔑  | user_id    | INT             | -        | FK       |                                   |
| 🔑  | friend_id  | INT             | -        | FK       |                                   |
|     | status     | INT             |          |          | one of PENDING, ACCEPTED, BLOCKED |

---

<br><br>

**OAuth**

|     | **필드명**     | **데이터 타입** | **길이** | **조건**         | **설명**                                                                                     |
| --- | -------------- | --------------- | -------- | ---------------- | -------------------------------------------------------------------------------------------- |
| 🔑  | oauth_id       | INT             | -        | **PK**, NOT NULL | `OAuth` 고유 식별자                                                                          |
| 🔑  | user_id        | INT             | -        | **FK**, NOT NULL | `Users` 테이블 참조                                                                          |
|     | provider       | TEXT            |          | NOT NULL         | - 어떤 OAuth 계정을 통해 로그인하는지 구분용(`“google”`, `“github”`)                         |
|     | provider_id    | INT             | -        | NOT NULL         | - provider에서 사용하는 유저 식별자 (예를 들어, google 내부에서 해당 유저를 구별하는 식별자) |
|     | provider_email | TEXT            |          | NOT NULL         | - provider에서 사용하는 계정 메일                                                            |

<br>

- **1:N 관계로 (1=Users, N=OAuth)**
  - 유저 한 명이 여러 OAuth 계정(google, github ..)을 연결할 수 있는 구조
- **`UNIQUE (provider, provider_id)` 제약 주기**
  - provider_id는 provider에서 사용하는 유저 식별자이다. 해당 provider 내부에서는 고유한 값이지만, `OAuth` 테이블 내에서는 provider가 다르면 중복될 수가 있음
  - `UNIQUE (provider, provider_id)`와 같이 제약을 주면, 같은 provider 내에서 중복 안 되게 가능

**❗ 고민되는 부분**

```
- user_id를 외래키로 들고있기 위해 UserTable에서 해당하는 유저를 찾아야 하는데 어떻게 찾을지?
- 아직 등록하지 않은 신규 유저라면 user_id를 외래키로 저장할 수 없을텐데 NULL로 해야할지,
	아니면 이 타이밍에 신규 유저를 따로 생성해야 하는건지
```

---

<br><br>

**~~RefreshTokens (JWT)~~**

|     | **필드명** | **데이터 타입** | **길이** | **조건** | **설명** |
| --- | ---------- | --------------- | -------- | -------- | -------- |
|     |            |                 |          |          |          |

---

<br><br>

**~~Lobby~~**

> 사용자가 ‘현재 열려있는 토너먼트 리스트’를 보는 곳

|     | **필드명** | **데이터 타입** | **길이** | **조건** | **설명** |
| --- | ---------- | --------------- | -------- | -------- | -------- |
|     |            |                 |          |          |          |

**❗ 고민되는 부분**

```
- Lobby 테이블을 따로 두어야할지가 고민..
	넣을만한 속성으로 lobby_id만 떠오르는데, 사실 로비가 하나라면 tournament 테이블에서 lobby_id를
	외래키로 들고있는 게 의미가 없을 것 같음
- Lobby 테이블을 생성할거라면 어떤 속성을 담아줄지
```

---

<br><br>

**GameRoom**

|     | **필드명**    | **데이터 타입** | **길이** | **조건**                | **설명**                               |
| --- | ------------- | --------------- | -------- | ----------------------- | -------------------------------------- |
| 🔑  | game_room_id  | INT             | -        | **PK**, NOT NULL        | `GameRoom` 고유 식별자                 |
| 🔑  | host_id       | INT             | -        | **FK**                  | `Player` 테이블 참조                   |
|     | name          | TEXT            |          |                         | 토너먼트 이름, ❗중복 불가로 할 건지   |
|     | max_users     | INT             | -        | NOT NULL                | ❗디폴트값 설정해줘야 함               |
| ❌  | ~~min_users~~ | INT             | -        | NOT NULL                |                                        |
|     | current_users | INT             | -        | NOT NULL, **DEFAULT 1** |                                        |
|     | is_public     | INT             | -        | NOT NULL, **DEFAULT 1** | 게임방이 public인지 아닌지 여부        |
| ❌  | ~~password~~  | TEXT            |          |                         | ~~게임방이 public이 아닐 경우에 필요~~ |

- **테이블 속성에 `password` 넣는 방식 말고 다른 방식 고민해보기**

  - 패스워드만 알면 들어올 수 있다던가.. 여러 문제가 발생함
  - **다른 방법**
    1. **초대 방식**
    2. **게임 이름 또는 특정 코드 입력 방식**

- current_users 빼고 Player 수로. 게임 끝나면 player 삭제

- CLOSED로 게임 읽기 권한으로만

---

<br><br>

**Player**

|     | **필드명**    | **데이터 타입** | **길이** | **조건**            | **설명**                                                    |
| --- | ------------- | --------------- | -------- | ------------------- | ----------------------------------------------------------- |
| ❌  | ~~player_id~~ | INT             | -        | **PK**, NOT NULL    | ❌`Player` 테이블 고유 식별자 따로 필요없을듯               |
| 🔑  | user_id       | INT             | -        | **FK**, NOT NULL    | `Users` 테이블 참조                                         |
| 🔑  | game_room_id  | INT             | -        | **FK**, NOT NULL    | `GameRoom` 테이블 참조                                      |
| ❌  | ~~is_host~~   | INT             | -        | NOT NULL            | ❌`GameRoom` 테이블에서 host_id를 user_id로 참조로 들고있음 |
|     | is_ready      | INT             | -        | DEFAULT 0, NOT NULL |                                                             |

- **GameRoom 테이블과 1:N 관계 (1=GameRoom, N=Player)**
  <br><br>

---

<br>

**Rounds**

|     | **필드명**    | **데이터 타입** | **길이** | **조건**         | **설명**                                      |
| --- | ------------- | --------------- | -------- | ---------------- | --------------------------------------------- |
| 🔑  | round_id      |                 |          | **PK**, NOT NULL | `Round` 테이블 고유 식별자                    |
| 🔑  | game_room_id  |                 |          | **FK**           | `GameRoom` 테이블 참조                        |
| 🔑  | player1_id    | INT             | -        | **FK, NULLABLE** | `User` 테이블 참조                            |
| 🔑  | player2_id    | INT             | -        | **FK**           | `User` 테이블 참조                            |
| 🔑  | player1_score | INT             | -        |                  |                                               |
| 🔑  | player2_score | INT             | -        | **NULLABLE**     |                                               |
|     | status        | INT             |          |                  | - one of PENDING, ONGOING, FfINISHED, ABORTED |
|     | depth         | INT             | -        |                  |                                               |

---

<br><br>

**~~GameHistory~~**

|     | **필드명**   | **데이터 타입** | **길이** | **조건**         | **설명**               |
| --- | ------------ | --------------- | -------- | ---------------- | ---------------------- |
| 🔑  | game_room_id | INT             | -        | **FK**, NOT NULL | `GameRoom` 테이블 참조 |
| 🔑  | user_id      | INT             | -        | **FK**, NOT NULL | `User` 테이블 참조     |
| 🔑  | rival_id     | INT             | -        | **FK**           | `User` 테이블 참조     |
| 🔑  | user_score   | INT             | -        | NOT NULL         |                        |
| 🔑  | rival_score  | INT             | -        | NOT NULL         |                        |
| 🔑  | result       | TEXT            |          |                  | win / lose             |

**winner도 필요없을듯, 점수 비교하면 되니까**

---

<br><br>

**~~playerStat~~ → (1) DB에서 가상처리, (2)백엔드에서 처리, (3) 프론트엔드에서 처리**

|     | **필드명**          | **데이터 타입** | **길이** | **조건** | **설명** |
| --- | ------------------- | --------------- | -------- | -------- | -------- |
| 🔑  | user_id             |                 |          |          |          |
|     | total_games         |                 |          |          |          |
|     | total_wins          |                 |          |          |          |
|     | total_losses        |                 |          |          |          |
|     | total_draw          |                 |          |          |          |
|     | total_score_for     |                 |          |          |          |
|     | total_score_against |                 |          |          |          |
|     | tournaments_played  |                 |          |          |          |
|     | tournaments_won     |                 |          |          |          |
