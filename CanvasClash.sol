// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "@openzeppelin/contracts@5.2.0/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts@5.2.0/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts@5.2.0/token/ERC721/utils/ERC721Holder.sol";
import "@openzeppelin/contracts@5.2.0/utils/ReentrancyGuard.sol";

// REMIX VM ONLY. Select AutoDemo, set Value to 20 Gwei and deploy.
// Success means that the full demo ran and every check below passed.
contract AutoDemo {
    bool public immutable passed;
    CanvasClashVMTest public immutable test;
    event CanvasClashPassed(address game, address token, address buyer, uint256 refundedWei);

    constructor() payable {
        require(msg.value == 20 gwei, "Use exactly 20 Gwei in Remix VM");
        CanvasClashVMTest t = new CanvasClashVMTest();
        test = t;
        t.runDemo{value: msg.value}();
        require(t.passed(), "The demo did not finish");
        require(t.game().ownerOf(1) == address(t.buyer()), "NFT owner mismatch");
        require(t.game().price(1) == 0, "Listing still active");
        require(t.token().totalSupply() == 0, "INK still in circulation");
        require(address(this).balance >= msg.value, "Deposit was not returned");
        (bool ok,) = payable(msg.sender).call{value: msg.value}("");
        require(ok, "Could not return the test deposit");
        passed = true;
        emit CanvasClashPassed(address(t.game()), address(t.token()), address(t.buyer()), msg.value);
    }

    receive() external payable {}
}

// Classroom prototype. Use Remix VM first. No mainnet audit.
// Every INK is backed by exactly 1 gwei of deposited native currency.
contract CanvasInk is ERC20, ReentrancyGuard {
    uint256 public constant UNIT = 1 gwei;
    event Exchanged(address indexed trader, bool boughtInk, uint256 ink, uint256 weiAmount);

    constructor() ERC20("Canvas Clash Ink", "INK") {}

    function decimals() public pure override returns (uint8) { return 0; }

    function buyINK() external payable nonReentrant {
        require(msg.value > 0 && msg.value % UNIT == 0, "Use whole gwei");
        uint256 n = msg.value / UNIT;
        _mint(msg.sender, n);
        emit Exchanged(msg.sender, true, n, msg.value);
    }

    function redeemINK(uint256 n) external nonReentrant {
        require(n > 0, "Zero INK");
        _burn(msg.sender, n);
        uint256 weiAmount = n * UNIT;
        (bool ok,) = payable(msg.sender).call{value: weiAmount}("");
        require(ok, "Payment failed");
        emit Exchanged(msg.sender, false, n, weiAmount);
    }
}

contract CanvasClash is ERC721URIStorage, ReentrancyGuard {
    CanvasInk public immutable ink;
    address public immutable captain;
    uint256 public nextId = 1;
    uint256 public constant REQUIRED_LIKES = 2;
    uint256 public constant MINT_FEE = 4;
    uint256 public constant REWARD = 6;

    struct Entry {
        address artist;
        string uri;
        uint256 likes;
        bool rewarded;
        bool minted;
    }
    mapping(uint256 => Entry) public entries;
    mapping(address => bool) public player;
    mapping(address => uint256) public canvases;
    mapping(bytes32 => bool) private usedURI;
     mapping(uint256 => mapping(address => bool)) public voted;
    mapping(uint256 => uint256) public price;

    event Joined(address indexed wallet);
    event Posted(uint256 indexed id, address indexed artist, string uri);
    event Liked(uint256 indexed id, address indexed curator);
    event Rewarded(uint256 indexed id, address indexed artist, uint256 amount);
    event Listed(uint256 indexed id, address indexed seller, uint256 amount);
    event Sold(uint256 indexed id, address indexed seller, address indexed buyer, uint256 amount);

    constructor() ERC721("Canvas Clash", "CLASH") {
        captain = msg.sender;
        ink = new CanvasInk();
        _join(msg.sender);
    }

    function _join(address who) private {
        require(who != address(0) && !player[who], "Invalid or joined");
        player[who] = true;
        canvases[who] = 25;
        emit Joined(who);
    }

    function invite(address who) external {
        require(msg.sender == captain, "Captain only");
        _join(who);
    }

    // For a classroom pilot, fund rewards by transferring INK to this contract.
    function pool() public view returns (uint256) {
        return ink.balanceOf(address(this));
    }

    function buyCanvas() external {
        require(player[msg.sender], "Join first");
        require(ink.transferFrom(msg.sender, address(this), 2), "Payment failed");
        canvases[msg.sender]++;
    }

    function submit(string calldata uri) external returns (uint256 id) {
        require(canvases[msg.sender] != 0, "No canvas");
        bytes32 key = keccak256(bytes(uri));
        require(bytes(uri).length > 0 && bytes(uri).length <= 512, "Invalid URI");
        require(!usedURI[key], "Duplicate URI");
        usedURI[key] = true;
        canvases[msg.sender]--;
        id = nextId++;
        entries[id] = Entry(msg.sender, uri, 0, false, false);
        emit Posted(id, msg.sender, uri);
    }

    function likeArt(uint256 id) external {
        Entry storage e = entries[id];
        require(player[msg.sender] && e.artist != address(0), "Unknown player or art");
        require(msg.sender != e.artist && !voted[id][msg.sender], "Invalid vote");
        voted[id][msg.sender] = true;
        e.likes++;
        emit Liked(id, msg.sender);
    }

    function claimReward(uint256 id) external {
        Entry storage e = entries[id];
        require(e.artist == msg.sender && e.likes >= REQUIRED_LIKES, "Not eligible");
         require(!e.rewarded && pool() >= REWARD, "Claimed or pool low");
        e.rewarded = true;
        require(ink.transfer(msg.sender, REWARD), "Reward failed");
        emit Rewarded(id, msg.sender, REWARD);
    }

    function mintArt(uint256 id) external nonReentrant {
        Entry storage e = entries[id];
        require(e.artist == msg.sender && e.likes >= REQUIRED_LIKES, "Not eligible");
        require(!e.minted, "Already minted");
        e.minted = true;
        require(ink.transferFrom(msg.sender, address(this), MINT_FEE), "Fee failed");
        _safeMint(msg.sender, id);
        _setTokenURI(id, e.uri);
    }

    // Use zero to cancel a listing.
    function listArt(uint256 id, uint256 amount) external {
        require(ownerOf(id) == msg.sender, "Owner only");
        price[id] = amount;
        emit Listed(id, msg.sender, amount);
    }

    function buyArt(uint256 id, address seller, uint256 expectedPrice) external nonReentrant {
        require(ownerOf(id) == seller && seller != msg.sender, "Check seller");
        require(expectedPrice != 0 && price[id] == expectedPrice, "Check price");
        require(ink.transferFrom(msg.sender, seller, expectedPrice), "Payment failed");
        _safeTransfer(seller, msg.sender, id);
        emit Sold(id, seller, msg.sender, expectedPrice);
    }

    // A previous owner's price must never survive a transfer.
    function _update(address to, uint256 id, address auth)
        internal override returns (address)
    {
        delete price[id];
        return super._update(to, id, auth);
    }
}

// Remix VM helpers only. Never deploy these two contracts to a live chain.
contract DemoPeer is ERC721Holder {
    address private immutable driver;
    CanvasClash private immutable gallery;
    CanvasInk private immutable token;

    constructor(CanvasClash g) {
        driver = msg.sender;
        gallery = g;
        token = g.ink();
    }
    modifier onlyDriver() {
        require(msg.sender == driver, "Demo driver only");
        _;
    }
    receive() external payable {}

    function vote(uint256 id) external onlyDriver { gallery.likeArt(id); }

    function purchase(uint256 id, uint256 cost) external onlyDriver {
        token.approve(address(gallery), cost);
        gallery.buyArt(id, driver, cost);
    }

    function cashOut() external onlyDriver {
        token.redeemINK(token.balanceOf(address(this)));
        (bool ok,) = payable(driver).call{value: address(this).balance}("");
        require(ok, "Demo refund failed");
    }
}

contract CanvasClashVMTest is ERC721Holder {
    CanvasClash public immutable game;
    CanvasInk public immutable token;
    DemoPeer public immutable buyer;
    DemoPeer public immutable curator;
    bool public passed;
    event DemoPassed(address game, address token, address newOwner, uint256 refundWei);

    constructor() {
        // Some local VMs use chain ID 1. Allow that only for a low-height lab chain.
        // This check is a guardrail. Always select an unforked Remix VM.
        require((block.chainid != 1 || block.number < 100000) &&
                block.chainid != 8453 && block.chainid != 11155111 &&
                block.chainid != 84532, "Use a fresh Remix VM");
        CanvasClash g = new CanvasClash();
        game = g;
        token = g.ink();
        DemoPeer b = new DemoPeer(g);
        DemoPeer c = new DemoPeer(g);
        buyer = b;
        curator = c;
        g.invite(address(b));
        g.invite(address(c));
    }
    receive() external payable {}

    function _mustFail(address target, bytes memory data) private {
        (bool ok,) = target.call(data);
        require(!ok, "Unexpected success");
    }

    // Deploy with zero value. Then send exactly 20 gwei to runDemo.
    function runDemo() external payable {
        require(!passed, "Deploy a fresh test");
        require(msg.value == 20 gwei, "Set Value to 20 Gwei");
        passed = true; // A failed check rolls the entire transaction back.

        token.buyINK{value: msg.value}();
        require(token.balanceOf(address(this)) == 20, "Exchange failed");
        token.transfer(address(game), 6);
        token.transfer(address(buyer), 14);
        require(game.pool() == 6, "Funding failed");
        _mustFail(address(token), abi.encodeCall(CanvasInk.redeemINK, (1)));

        uint256 id = game.submit("ipfs://vm-placeholder/kite.json");
        require(id == 1 && game.canvases(address(this)) == 24, "Submission failed");
        _mustFail(address(game), abi.encodeCall(CanvasClash.likeArt, (id)));
        _mustFail(address(game), abi.encodeCall(CanvasClash.submit, ("ipfs://vm-placeholder/kite.json")));
        buyer.vote(id);
        _mustFail(address(buyer), abi.encodeCall(DemoPeer.vote, (id)));
        _mustFail(address(game), abi.encodeCall(CanvasClash.claimReward, (id)));
        curator.vote(id);
        game.claimReward(id);
        require(token.balanceOf(address(this)) == 6, "Reward failed");
        token.approve(address(game), 4);
        game.mintArt(id);
        require(game.ownerOf(id) == address(this), "Wrong minter");
        require(game.pool() == 4, "Wrong fee");
        require(token.balanceOf(address(this)) == 2, "Wrong artist balance");
        game.listArt(id, 5);
        _mustFail(address(buyer), abi.encodeCall(DemoPeer.purchase, (id, 4)));
        buyer.purchase(id, 5);
        require(game.ownerOf(id) == address(buyer), "Wrong buyer");
        require(game.price(id) == 0, "Stale price");
        require(token.balanceOf(address(this)) == 7, "Seller not paid");
        require(token.balanceOf(address(buyer)) == 9, "Buyer charged incorrectly");

        // Refill the pool using a canvas purchase, then prove no double claim.
        token.approve(address(game), 2);
        game.buyCanvas();
        require(game.pool() == 6 && game.canvases(address(this)) == 25, "Canvas failed");
        _mustFail(address(game), abi.encodeCall(CanvasClash.claimReward, (id)));
        uint256 second = game.submit("ipfs://vm-placeholder/valley.json");
        buyer.vote(second);
        curator.vote(second);
        game.claimReward(second);
        require(game.pool() == 0 && token.balanceOf(address(this)) == 11, "Second reward failed");

        buyer.cashOut();
        token.redeemINK(11);
        require(token.totalSupply() == 0 && address(this).balance >= msg.value, "Reserve mismatch");
        (bool ok,) = payable(msg.sender).call{value: msg.value}("");
        require(ok, "Refund failed");
        emit DemoPassed(address(game), address(token), address(buyer), msg.value);
    }
}

// SEPOLIA ONLY. One real testnet transaction bootstraps the group game.
// Deploy once from the artist's test wallet with exactly 20 Gwei.
// 20 INK bought, 14 INK redeemed, 6 INK retained as a reward pool.
contract SepoliaClash is CanvasClash {
    event GroupGameReady(
        address indexed artist,
        address indexed inkContract,
        uint256 purchased,
        uint256 redeemed,
        uint256 rewardPool,
        uint256 refundWei
    );

    constructor() payable {
        require(block.chainid == 11155111, "Select Ethereum Sepolia");
        require(msg.value == 20 gwei, "Set Value to 20 Gwei");
        CanvasInk currency = ink;
        currency.buyINK{value: msg.value}();
        require(currency.balanceOf(address(this)) == 20, "Purchase failed");
        currency.redeemINK(14);
        require(currency.totalSupply() == 6 && pool() == 6, "Wrong reward pool");
        require(address(currency).balance >= 6 gwei, "Unbacked supply");
        (bool sent,) = payable(msg.sender).call{value: 14 gwei}("");
        require(sent, "Test ETH refund failed");
        emit GroupGameReady(msg.sender, address(currency), 20, 14, 6, 14 gwei);
    }
}
