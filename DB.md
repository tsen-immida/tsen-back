```mermaid
erDiagram
    USER ||--o{ PLAYER : becomes
    USER ||--|| PASSKEY : is_authorized_by
    GAMEROOM ||--|{ PLAYER : contains
    GAMEROOM ||--|{ ROUND : contains
    PLAYER ||--|{ ROUND : plays
    USER {
        id INTEGER PK
        nickname TEXT
        email TEXT
        pwHash TEXT
        followingId INTEGER FK
    }
    PASSKEY {
        id TEXT PK
        userId INTEGER FK
        publicKey BLOB
        webauthnUserId TEXT
        counter INTEGER
        deviceType TEXT "'singleDevice' | 'multiDevice'"
        backedUp INTEGER "0 | 1"
        transports TEXT "['ble' | 'cable' | 'hybrid' | 'internal' | 'nfc' | 'smart-card' | 'usb']"
    }
    PLAYER {
        userId INTEGER FK
        roomId INTEGER FK
        ready INTEGER "0 | 1"
    }
    GAMEROOM {
        id INTEGER PK
        hostId INTEGER FK
        maxUser INTEGER
        public INTEGER "0 | 1"
        closed INTEGER "0 | 1"
    }
    ROUND {
        id INTEGER PK
        roomId INTEGER FK
        player1Id INTEGER FK
        player2Id TEXT FK "NULLABLE"
        player1Score INTEGER
        player2Score INTEGER "NULLABLE"
        depth INTEGER
        status INTEGER "PENDING(0) | ONGOING(1) | FINISHED(2) | ABORTED(3) }"
    }
```
