USE blogbarbie;

CREATE TABLE IF NOT EXISTS login (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS mensagens_contato (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    assunto VARCHAR(150) NOT NULL,
    mensagem TEXT NOT NULL,
    data_envio TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categorias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    descricao TEXT
);

CREATE TABLE IF NOT EXISTS tags (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS midias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    url VARCHAR(255) NOT NULL,
    tipo VARCHAR(50),
    legenda TEXT
);

CREATE TABLE IF NOT EXISTS denuncias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    login_id INT NOT NULL,
    motivo VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pendente',
    data_denuncia DATETIME NOT NULL,
    FOREIGN KEY (login_id) REFERENCES login(id)
);

-- Relação de muitos para muitos: uma mídia pode ter várias categorias e tags.
CREATE TABLE IF NOT EXISTS midias_categorias (
    midia_id INT NOT NULL,
    categoria_id INT NOT NULL,
    PRIMARY KEY (midia_id, categoria_id),
    FOREIGN KEY (midia_id) REFERENCES midias(id) ON DELETE CASCADE,
    FOREIGN KEY (categoria_id) REFERENCES categorias(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS midias_tags (
    midia_id INT NOT NULL,
    tag_id INT NOT NULL,
    PRIMARY KEY (midia_id, tag_id),
    FOREIGN KEY (midia_id) REFERENCES midias(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

-- Categorias iniciais (sem duplicar caso o script seja executado novamente).
INSERT INTO categorias (nome, descricao)
SELECT 'Moda', 'Looks, roupas, tendências e estilo pessoal.'
WHERE NOT EXISTS (SELECT 1 FROM categorias WHERE nome = 'Moda');

INSERT INTO categorias (nome, descricao)
SELECT 'Beleza', 'Cuidados, maquiagem, cabelo e autocuidado.'
WHERE NOT EXISTS (SELECT 1 FROM categorias WHERE nome = 'Beleza');

INSERT INTO categorias (nome, descricao)
SELECT 'Inspiração', 'Referências visuais e ideias criativas.'
WHERE NOT EXISTS (SELECT 1 FROM categorias WHERE nome = 'Inspiração');

-- Tags iniciais.
INSERT INTO tags (nome) SELECT 'rosa' WHERE NOT EXISTS (SELECT 1 FROM tags WHERE nome = 'rosa');
INSERT INTO tags (nome) SELECT 'moda' WHERE NOT EXISTS (SELECT 1 FROM tags WHERE nome = 'moda');
INSERT INTO tags (nome) SELECT 'beleza' WHERE NOT EXISTS (SELECT 1 FROM tags WHERE nome = 'beleza');
INSERT INTO tags (nome) SELECT 'inspiração' WHERE NOT EXISTS (SELECT 1 FROM tags WHERE nome = 'inspiração');

-- Imagens que já acompanham o projeto na pasta imagem/.
INSERT INTO midias (url, tipo, legenda)
SELECT 'midia1.jpg', 'imagem', 'Cabelo e estilo para dias de sol.'
WHERE NOT EXISTS (SELECT 1 FROM midias WHERE url = 'midia1.jpg');
INSERT INTO midias (url, tipo, legenda)
SELECT 'midia2.jpg', 'imagem', 'Acessórios que completam o visual.'
WHERE NOT EXISTS (SELECT 1 FROM midias WHERE url = 'midia2.jpg');
INSERT INTO midias (url, tipo, legenda)
SELECT 'midia3.jpg', 'imagem', 'Inspiração em tons de rosa.'
WHERE NOT EXISTS (SELECT 1 FROM midias WHERE url = 'midia3.jpg');
INSERT INTO midias (url, tipo, legenda)
SELECT 'midia4.jpg', 'imagem', 'Flores, cores e referências.'
WHERE NOT EXISTS (SELECT 1 FROM midias WHERE url = 'midia4.jpg');
INSERT INTO midias (url, tipo, legenda)
SELECT 'midia5.jpg', 'imagem', 'Ideias para uma rotina de beleza.'
WHERE NOT EXISTS (SELECT 1 FROM midias WHERE url = 'midia5.jpg');
INSERT INTO midias (url, tipo, legenda)
SELECT 'midia6.jpg', 'imagem', 'Um espaço para novas ideias.'
WHERE NOT EXISTS (SELECT 1 FROM midias WHERE url = 'midia6.jpg');

-- Associa cada imagem às categorias e tags correspondentes.
INSERT IGNORE INTO midias_categorias (midia_id, categoria_id)
SELECT m.id, c.id FROM midias m JOIN categorias c
WHERE (m.url IN ('midia1.jpg', 'midia2.jpg') AND c.nome = 'Moda')
   OR (m.url IN ('midia3.jpg', 'midia5.jpg') AND c.nome = 'Beleza')
   OR (m.url IN ('midia4.jpg', 'midia6.jpg') AND c.nome = 'Inspiração');

INSERT IGNORE INTO midias_tags (midia_id, tag_id)
SELECT m.id, t.id FROM midias m JOIN tags t
WHERE (m.url IN ('midia1.jpg', 'midia2.jpg') AND t.nome IN ('moda', 'rosa'))
   OR (m.url IN ('midia3.jpg', 'midia5.jpg') AND t.nome IN ('beleza', 'rosa'))
   OR (m.url IN ('midia4.jpg', 'midia6.jpg') AND t.nome IN ('inspiração', 'rosa'));

-- Conferência das tabelas e das mídias cadastradas.
SHOW TABLES;
SELECT * FROM midias ORDER BY id;