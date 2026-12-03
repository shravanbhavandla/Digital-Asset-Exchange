import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

function Chat() {
  const navigate = useNavigate();
  const location = useLocation();

  /* =====================================================
     CURRENT USER
  ===================================================== */

  const [currentUser, setCurrentUser] = useState(
    localStorage.getItem(
      "digitalAssetExchangeCurrentUser"
    ) || ""
  );

  const [role, setRole] = useState(
    localStorage.getItem(
      "digitalAssetExchangeUserRole"
    ) || ""
  );

  /* =====================================================
     CHAT STATES
  ===================================================== */

  const [chats, setChats] = useState([]);

  const [selectedChat, setSelectedChat] =
    useState(null);

  const [message, setMessage] =
    useState("");

  const messagesEndRef =
    useRef(null);

  /* =====================================================
     ADMIN
  ===================================================== */

  const ADMIN_EMAIL =
    "shravanbhavandla@gmail.com";

  /* =====================================================
     PRODUCT INFORMATION
  ===================================================== */

  const product =
    location.state?.product || null;

  const vendorEmail =
    location.state?.vendorEmail ||
    product?.vendorEmail ||
    product?.sellerEmail ||
    "";

  const productId =
    location.state?.productId ||
    product?.id ||
    "";

  const productName =
    location.state?.productName ||
    product?.name ||
    "";

  /* =====================================================
     LOGIN CHECK
  ===================================================== */

  useEffect(() => {
    const logged =
      localStorage.getItem(
        "digitalAssetExchangeLoggedIn"
      ) === "true";

    if (!logged) {
      navigate("/login");
      return;
    }

    setCurrentUser(
      localStorage.getItem(
        "digitalAssetExchangeCurrentUser"
      ) || ""
    );

    setRole(
      localStorage.getItem(
        "digitalAssetExchangeUserRole"
      ) || ""
    );
  }, [navigate]);

  /* =====================================================
     GET ALL CHATS
  ===================================================== */

  const getAllChats = useCallback(() => {
    try {
      const saved =
        JSON.parse(
          localStorage.getItem(
            "digitalAssetExchangeChats"
          )
        ) || [];

      return Array.isArray(saved)
        ? saved
        : [];
    } catch (error) {
      console.error(
        "Unable to load chats:",
        error
      );

      return [];
    }
  }, []);

  /* =====================================================
     SAVE ALL CHATS
  ===================================================== */

  const saveAllChats = useCallback(
    (allChats) => {
      localStorage.setItem(
        "digitalAssetExchangeChats",
        JSON.stringify(allChats)
      );

      window.dispatchEvent(
        new Event(
          "digitalAssetExchangeChatUpdated"
        )
      );
    },
    []
  );

  /* =====================================================
     GET MY CHATS
  ===================================================== */

  const getMyChats = useCallback(
    (allChats = getAllChats()) => {
      if (!currentUser) {
        return [];
      }

      /*
       * ADMIN CAN SEE:
       *
       * Vendor -> Admin chats
       * Vendee -> Admin chats if created later
       */

      if (role === "admin") {
        return allChats.filter(
          (chat) =>
            chat.adminEmail
              ?.toLowerCase() ===
              ADMIN_EMAIL.toLowerCase() ||
            chat.adminEmail
              ?.toLowerCase() ===
              currentUser.toLowerCase()
        );
      }

      /*
       * VENDOR
       */

      if (role === "vendor") {
        return allChats.filter(
          (chat) =>
            chat.vendorEmail
              ?.toLowerCase() ===
            currentUser.toLowerCase()
        );
      }

      /*
       * VENDEE
       */

      if (role === "vendee") {
        return allChats.filter(
          (chat) =>
            chat.vendeeEmail
              ?.toLowerCase() ===
            currentUser.toLowerCase()
        );
      }

      return [];
    },
    [currentUser, role, getAllChats]
  );

  /* =====================================================
     LOAD CHATS
  ===================================================== */

  const loadChats = useCallback(() => {
    const allChats =
      getAllChats();

    let myChats =
      getMyChats(allChats);

    /*
     * Latest chat first
     */

    myChats.sort(
      (a, b) =>
        new Date(
          b.updatedAt || 0
        ) -
        new Date(
          a.updatedAt || 0
        )
    );

    setChats(myChats);

    /* =================================================
       VENDOR -> ADMIN CHAT
    ================================================= */

    if (
      role === "vendor" &&
      !vendorEmail &&
      !productId
    ) {
      let adminChat =
        allChats.find(
          (chat) =>
            chat.chatType ===
              "vendor-admin" &&
            chat.vendorEmail
              ?.toLowerCase() ===
              currentUser.toLowerCase() &&
            chat.adminEmail
              ?.toLowerCase() ===
              ADMIN_EMAIL.toLowerCase()
        );

      if (!adminChat) {
        adminChat = {
          id:
            "chat_admin_" +
            Date.now() +
            "_" +
            Math.random()
              .toString(36)
              .substring(2, 8),

          chatType:
            "vendor-admin",

          vendorEmail:
            currentUser,

          adminEmail:
            ADMIN_EMAIL,

          vendorName:
            localStorage.getItem(
              "digitalAssetExchangeUserName"
            ) || "Vendor",

          adminName:
            "Admin",

          productId: "",

          productName:
            "Admin Support",

          messages: [],

          createdAt:
            new Date().toISOString(),

          updatedAt:
            new Date().toISOString(),

          unreadForAdmin: 0,

          unreadForVendor: 0,
        };

        allChats.push(
          adminChat
        );

        saveAllChats(
          allChats
        );
      }

      setChats(
        getMyChats(allChats)
      );

      setSelectedChat(
        adminChat
      );

      return;
    }

    /* =================================================
       VENDEE -> VENDOR PRODUCT CHAT
    ================================================= */

    if (
      role === "vendee" &&
      vendorEmail &&
      productId
    ) {
      let existingChat =
        allChats.find(
          (chat) =>
            chat.vendeeEmail
              ?.toLowerCase() ===
              currentUser.toLowerCase() &&
            chat.vendorEmail
              ?.toLowerCase() ===
              vendorEmail.toLowerCase() &&
            String(
              chat.productId
            ) ===
              String(productId)
        );

      if (!existingChat) {
        existingChat = {
          id:
            "chat_" +
            Date.now() +
            "_" +
            Math.random()
              .toString(36)
              .substring(2, 8),

          chatType:
            "vendee-vendor",

          productId:
            productId,

          productName:
            productName,

          vendorEmail:
            vendorEmail,

          vendeeEmail:
            currentUser,

          messages: [],

          createdAt:
            new Date().toISOString(),

          updatedAt:
            new Date().toISOString(),

          unreadForVendor: 0,

          unreadForVendee: 0,
        };

        allChats.push(
          existingChat
        );

        saveAllChats(
          allChats
        );
      }

      const updatedMyChats =
        getMyChats(allChats);

      setChats(
        updatedMyChats
      );

      setSelectedChat(
        existingChat
      );
    }
  }, [
    currentUser,
    role,
    vendorEmail,
    productId,
    productName,
    getAllChats,
    getMyChats,
    saveAllChats,
  ]);

  /* =====================================================
     LOAD CHAT
  ===================================================== */

  useEffect(() => {
    if (!currentUser) {
      return;
    }

    loadChats();
  }, [
    currentUser,
    loadChats,
  ]);

  /* =====================================================
     LISTEN FOR CHAT UPDATES
  ===================================================== */

  useEffect(() => {
    const handleChatUpdate = () => {
      const allChats =
        getAllChats();

      const myChats =
        getMyChats(allChats);

      myChats.sort(
        (a, b) =>
          new Date(
            b.updatedAt || 0
          ) -
          new Date(
            a.updatedAt || 0
          )
      );

      setChats(
        myChats
      );

      if (selectedChat) {
        const updatedChat =
          allChats.find(
            (chat) =>
              chat.id ===
              selectedChat.id
          );

        if (updatedChat) {
          setSelectedChat(
            updatedChat
          );
        }
      }
    };

    window.addEventListener(
      "digitalAssetExchangeChatUpdated",
      handleChatUpdate
    );

    window.addEventListener(
      "storage",
      handleChatUpdate
    );

    return () => {
      window.removeEventListener(
        "digitalAssetExchangeChatUpdated",
        handleChatUpdate
      );

      window.removeEventListener(
        "storage",
        handleChatUpdate
      );
    };
  }, [
    getAllChats,
    getMyChats,
    selectedChat,
  ]);

  /* =====================================================
     SCROLL TO LAST MESSAGE
  ===================================================== */

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [selectedChat]);

  /* =====================================================
     OPEN CHAT
  ===================================================== */

  const openChat = (chat) => {
    setSelectedChat(chat);

    const allChats =
      getAllChats();

    const updatedChats =
      allChats.map(
        (item) => {
          if (
            item.id !==
            chat.id
          ) {
            return item;
          }

          const updated = {
            ...item,
          };

          if (
            role === "admin"
          ) {
            updated.unreadForAdmin =
              0;
          }

          if (
            role === "vendor"
          ) {
            updated.unreadForVendor =
              0;
          }

          if (
            role === "vendee"
          ) {
            updated.unreadForVendee =
              0;
          }

          return updated;
        }
      );

    saveAllChats(
      updatedChats
    );

    const updatedChat =
      updatedChats.find(
        (item) =>
          item.id ===
          chat.id
      );

    setSelectedChat(
      updatedChat
    );

    setChats(
      getMyChats(
        updatedChats
      )
    );
  };

  /* =====================================================
     SEND MESSAGE
  ===================================================== */

  const sendMessage = (e) => {
    e.preventDefault();

    const text =
      message.trim();

    if (!text) {
      return;
    }

    if (!selectedChat) {
      return;
    }

    const allChats =
      getAllChats();

    const newMessage = {
      id:
        "msg_" +
        Date.now() +
        "_" +
        Math.random()
          .toString(36)
          .substring(2, 8),

      sender:
        role,

      senderEmail:
        currentUser,

      senderName:
        role === "admin"
          ? "Admin"
          : localStorage.getItem(
              "digitalAssetExchangeUserName"
            ) ||
            (
              role ===
              "vendor"
                ? "Vendor"
                : "Vendee"
            ),

      message:
        text,

      timestamp:
        new Date().toISOString(),
    };

    const updatedChats =
      allChats.map(
        (chat) => {
          if (
            chat.id !==
            selectedChat.id
          ) {
            return chat;
          }

          const updatedChat = {
            ...chat,

            messages: [
              ...(chat.messages ||
                []),
              newMessage,
            ],

            updatedAt:
              new Date().toISOString(),
          };

          /*
           * Vendor sends message
           */

          if (
            role === "vendor"
          ) {
            updatedChat.unreadForAdmin =
              Number(
                updatedChat.unreadForAdmin ||
                  0
              ) + 1;
          }

          /*
           * Vendee sends message
           */

          if (
            role === "vendee"
          ) {
            updatedChat.unreadForVendor =
              Number(
                updatedChat.unreadForVendor ||
                  0
              ) + 1;
          }

          /*
           * Admin sends message
           */

          if (
            role === "admin"
          ) {
            if (
              updatedChat.chatType ===
              "vendor-admin"
            ) {
              updatedChat.unreadForVendor =
                Number(
                  updatedChat.unreadForVendor ||
                    0
                ) + 1;
            } else {
              updatedChat.unreadForVendor =
                Number(
                  updatedChat.unreadForVendor ||
                    0
                ) + 1;
            }
          }

          return updatedChat;
        }
      );

    saveAllChats(
      updatedChats
    );

    const updatedChat =
      updatedChats.find(
        (chat) =>
          chat.id ===
          selectedChat.id
      );

    setSelectedChat(
      updatedChat
    );

    setChats(
      getMyChats(
        updatedChats
      )
    );

    setMessage("");
  };

  /* =====================================================
     CREATE VENDOR -> ADMIN CHAT
  ===================================================== */

  const createAdminChat = () => {
    if (
      role !== "vendor"
    ) {
      return;
    }

    const allChats =
      getAllChats();

    let existingChat =
      allChats.find(
        (chat) =>
          chat.chatType ===
            "vendor-admin" &&
          chat.vendorEmail
            ?.toLowerCase() ===
            currentUser.toLowerCase() &&
          chat.adminEmail
            ?.toLowerCase() ===
            ADMIN_EMAIL.toLowerCase()
      );

    if (
      !existingChat
    ) {
      existingChat = {
        id:
          "chat_admin_" +
          Date.now() +
          "_" +
          Math.random()
            .toString(36)
            .substring(2, 8),

        chatType:
          "vendor-admin",

        vendorEmail:
          currentUser,

        adminEmail:
          ADMIN_EMAIL,

        vendorName:
          localStorage.getItem(
            "digitalAssetExchangeUserName"
          ) || "Vendor",

        adminName:
          "Admin",

        productId: "",

        productName:
          "Admin Support",

        messages: [],

        createdAt:
          new Date().toISOString(),

        updatedAt:
          new Date().toISOString(),

        unreadForAdmin: 0,

        unreadForVendor: 0,
      };

      allChats.push(
        existingChat
      );

      saveAllChats(
        allChats
      );
    }

    setChats(
      getMyChats(
        allChats
      )
    );

    setSelectedChat(
      existingChat
    );
  };

  /* =====================================================
     GET OTHER PERSON
  ===================================================== */

  const getOtherPerson = (
    chat
  ) => {
    if (
      chat.chatType ===
      "vendor-admin"
    ) {
      if (
        role === "vendor"
      ) {
        return "Admin";
      }

      if (
        role === "admin"
      ) {
        return (
          chat.vendorName ||
          chat.vendorEmail ||
          "Vendor"
        );
      }
    }

    if (
      role === "vendor"
    ) {
      return (
        chat.vendeeEmail ||
        "Vendee"
      );
    }

    if (
      role === "vendee"
    ) {
      return (
        chat.vendorEmail ||
        "Vendor"
      );
    }

    return (
      chat.vendorEmail ||
      chat.vendeeEmail ||
      "User"
    );
  };

  /* =====================================================
     FORMAT TIME
  ===================================================== */

  const formatTime = (
    timestamp
  ) => {
    if (!timestamp) {
      return "";
    }

    return new Date(
      timestamp
    ).toLocaleString(
      [],
      {
        dateStyle:
          "short",

        timeStyle:
          "short",
      }
    );
  };

  /* =====================================================
     GET UNREAD COUNT
  ===================================================== */

  const getUnreadCount = (
    chat
  ) => {
    if (
      role === "admin"
    ) {
      return Number(
        chat.unreadForAdmin ||
          0
      );
    }

    if (
      role === "vendor"
    ) {
      return Number(
        chat.unreadForVendor ||
          0
      );
    }

    if (
      role === "vendee"
    ) {
      return Number(
        chat.unreadForVendee ||
          0
      );
    }

    return 0;
  };

  /* =====================================================
     UI
  ===================================================== */

  return (
    <div className="container py-4">

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="d-flex justify-content-between align-items-center mb-4">

        <div>

          <h2 className="fw-bold mb-1">

            <i className="bi bi-chat-dots me-2"></i>

            {role === "admin"
              ? "Admin Messages"
              : role === "vendor"
              ? "Chat with Admin"
              : "Messages"}

          </h2>

          <p className="text-muted mb-0">

            {role === "admin"
              ? "Communicate with vendors and assist them."
              : role === "vendor"
              ? "Contact the marketplace administrator for support."
              : "Communicate with vendors."}

          </p>

        </div>

        {role === "vendor" && (

          <button
            type="button"
            className="btn btn-primary"
            onClick={
              createAdminChat
            }
          >

            <i className="bi bi-headset me-2"></i>

            Chat with Admin

          </button>

        )}

      </div>

      {/* =================================================
          CHAT AREA
      ================================================= */}

      <div
        className="card border-0 shadow-sm overflow-hidden"
        style={{
          minHeight:
            "600px",
        }}
      >

        <div className="row g-0">

          {/* =================================================
              CHAT LIST
          ================================================= */}

          <div
            className="col-md-4 border-end"
            style={{
              minHeight:
                "600px",
            }}
          >

            <div className="p-3 border-bottom">

              <h6 className="fw-bold mb-0">

                Conversations

              </h6>

            </div>

            {chats.length ===
            0 ? (

              <div className="text-center p-4">

                <i
                  className="bi bi-chat-square-text text-muted"
                  style={{
                    fontSize:
                      "45px",
                  }}
                ></i>

                <p className="text-muted mt-3 mb-0">

                  {role ===
                  "admin"
                    ? "No vendor conversations yet."
                    : role ===
                      "vendor"
                    ? "No admin conversation yet."
                    : "No conversations yet."}

                </p>

              </div>

            ) : (

              chats.map(
                (chat) => {

                  const lastMessage =
                    chat.messages &&
                    chat.messages
                      .length >
                      0
                      ? chat.messages[
                          chat.messages
                            .length -
                            1
                        ]
                      : null;

                  const unread =
                    getUnreadCount(
                      chat
                    );

                  return (

                    <button
                      key={
                        chat.id
                      }
                      type="button"
                      className={`w-100 text-start border-0 border-bottom p-3 ${
                        selectedChat?.id ===
                        chat.id
                          ? "bg-light"
                          : "bg-white"
                      }`}
                      onClick={() =>
                        openChat(
                          chat
                        )
                      }
                    >

                      <div className="d-flex">

                        <div
                          className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0"
                          style={{
                            width:
                              "45px",

                            height:
                              "45px",
                          }}
                        >

                          <i
                            className={
                              chat.chatType ===
                              "vendor-admin"
                                ? "bi bi-shield-check"
                                : "bi bi-person"
                            }
                          ></i>

                        </div>

                        <div className="ms-3 overflow-hidden flex-grow-1">

                          <div className="d-flex justify-content-between align-items-center">

                            <strong className="d-block text-truncate">

                              {
                                getOtherPerson(
                                  chat
                                )
                              }

                            </strong>

                            {unread >
                              0 && (

                              <span className="badge bg-danger ms-2">

                                {unread}

                              </span>

                            )}

                          </div>

                          <small className="text-muted d-block text-truncate">

                            {chat.chatType ===
                            "vendor-admin"
                              ? "Admin Support"
                              : chat.productName ||
                                "Conversation"}

                          </small>

                          {lastMessage && (

                            <small className="text-muted d-block text-truncate mt-1">

                              {lastMessage.message}

                            </small>

                          )}

                        </div>

                      </div>

                    </button>
                  );
                }
              )

            )}

          </div>

          {/* =================================================
              CHAT WINDOW
          ================================================= */}

          <div
            className="col-md-8 d-flex flex-column"
            style={{
              minHeight:
                "600px",
            }}
          >

            {!selectedChat ? (

              <div className="d-flex flex-column align-items-center justify-content-center h-100 p-5">

                <i
                  className="bi bi-chat-heart text-primary"
                  style={{
                    fontSize:
                      "70px",
                  }}
                ></i>

                <h4 className="mt-3">

                  {role ===
                  "vendor"
                    ? "Chat with Admin"
                    : role ===
                      "admin"
                    ? "Vendor Support"
                    : "Select a conversation"}

                </h4>

                <p className="text-muted text-center">

                  {role ===
                  "vendor"
                    ? "Click 'Chat with Admin' to contact the marketplace administrator."
                    : role ===
                      "admin"
                    ? "Select a vendor conversation to reply."
                    : "Select a conversation from the left."}

                </p>

              </div>

            ) : (

              <>

                {/* =================================================
                    CHAT HEADER
                ================================================= */}

                <div className="p-3 border-bottom">

                  <div className="d-flex align-items-center">

                    <div
                      className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center"
                      style={{
                        width:
                          "45px",

                        height:
                          "45px",
                      }}
                    >

                      <i
                        className={
                          selectedChat.chatType ===
                          "vendor-admin"
                            ? "bi bi-shield-check"
                            : "bi bi-person"
                        }
                      ></i>

                    </div>

                    <div className="ms-3">

                      <h6 className="fw-bold mb-0">

                        {
                          getOtherPerson(
                            selectedChat
                          )
                        }

                      </h6>

                      <small className="text-muted">

                        {selectedChat.chatType ===
                        "vendor-admin"
                          ? "Admin Support"
                          : selectedChat.productName ||
                            "Conversation"}

                      </small>

                    </div>

                  </div>

                </div>

                {/* =================================================
                    MESSAGES
                ================================================= */}

                <div
                  className="flex-grow-1 p-4"
                  style={{
                    overflowY:
                      "auto",

                    background:
                      "#f8f9fa",

                    minHeight:
                      "420px",

                    maxHeight:
                      "450px",
                  }}
                >

                  {!selectedChat.messages ||
                  selectedChat.messages
                    .length ===
                    0 ? (

                    <div className="text-center text-muted py-5">

                      <i
                        className="bi bi-chat-dots"
                        style={{
                          fontSize:
                            "45px",
                        }}
                      ></i>

                      <p className="mt-3">

                        No messages yet.

                      </p>

                      <small>

                        Send a message to
                        start the
                        conversation.

                      </small>

                    </div>

                  ) : (

                    selectedChat.messages.map(
                      (msg) => {

                        const isMine =
                          msg.senderEmail
                            ?.toLowerCase() ===
                          currentUser.toLowerCase();

                        return (

                          <div
                            key={
                              msg.id
                            }
                            className={`d-flex mb-3 ${
                              isMine
                                ? "justify-content-end"
                                : "justify-content-start"
                            }`}
                          >

                            <div
                              style={{
                                maxWidth:
                                  "75%",
                              }}
                            >

                              <div
                                className={`p-3 rounded-3 ${
                                  isMine
                                    ? "bg-primary text-white"
                                    : "bg-white border"
                                }`}
                              >

                                {!isMine && (

                                  <small className="fw-bold d-block mb-1">

                                    {msg.senderName ||
                                      (msg.sender ===
                                      "admin"
                                        ? "Admin"
                                        : msg.sender ===
                                          "vendor"
                                        ? "Vendor"
                                        : "Vendee")}

                                  </small>

                                )}

                                <div>

                                  {
                                    msg.message
                                  }

                                </div>

                              </div>

                              <small
                                className={`text-muted d-block mt-1 ${
                                  isMine
                                    ? "text-end"
                                    : ""
                                }`}
                              >

                                {formatTime(
                                  msg.timestamp
                                )}

                              </small>

                            </div>

                          </div>

                        );
                      }
                    )

                  )}

                  <div
                    ref={
                      messagesEndRef
                    }
                  ></div>

                </div>

                {/* =================================================
                    MESSAGE INPUT
                ================================================= */}

                <form
                  onSubmit={
                    sendMessage
                  }
                  className="p-3 border-top bg-white"
                >

                  <div className="input-group">

                    <input
                      type="text"
                      className="form-control"
                      placeholder={
                        role ===
                        "admin"
                          ? "Reply to vendor..."
                          : "Type your message..."
                      }
                      value={
                        message
                      }
                      onChange={(
                        e
                      ) =>
                        setMessage(
                          e.target
                            .value
                        )
                      }
                    />

                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={
                        !message.trim()
                      }
                    >

                      <i className="bi bi-send me-1"></i>

                      Send

                    </button>

                  </div>

                </form>

              </>

            )}

          </div>

        </div>

      </div>

    </div>
  );
}

export default Chat;